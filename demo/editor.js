"use strict";

const byId = id => document.getElementById(id);
const screenCanvas = byId("screen");
const ctx = screenCanvas.getContext("2d");
const tools = document.querySelectorAll("[data-tool]");
const hints = {
  mask: "Draw a mask. Drag its center to move or its edges to resize.",
  pin: "Click to place the next numbered marker.",
  crop: "Drag to select the area to export."
};
let current = null;
let previous = null;
let layout = { crop: null, layers: [] };
let history = [];
let future = [];
let dirty = false;
let tool = "mask";
let preview = false;
let comparing = false;
let differences = null;
let drag = null;
let loading = false;
let replacing = false;
let batch = null;

// Volatile QA-only geometry. It never becomes a layout layer, a mask or a saved template.
const ignoredRegions = [];
const ignoreMessage="Only the comparison skips these areas. Their contents remain visible in exports.";
Object.assign(phrases,{
  "Ignore area":["Игнорировать область","Ignorar zona","Ignorar área","Bereich ignorieren"],
  "Remove last":["Убрать последнюю","Quitar última","Remover última","Letzten entfernen"],
  "Clear all ({n})":["Очистить все ({n})","Borrar todas ({n})","Limpar todas ({n})","Alle löschen ({n})"],
  "Drag around a changing area. This does not hide data.":[
    "Обведите изменяющуюся область. Данные останутся видны.",
    "Delimita la zona que cambia. Esto no oculta datos.",
    "Marque a área que muda. Isso não oculta dados.",
    "Veränderlichen Bereich aufziehen. Die Daten bleiben sichtbar."
  ],
  [ignoreMessage]:[
    "Эти области исключены только из сравнения. В экспорте данные останутся видны.",
    "Estas zonas solo se excluyen de la comparación. Los datos se verán en la exportación.",
    "Estas áreas são ignoradas apenas na comparação. Os dados continuam visíveis na exportação.",
    "Diese Bereiche werden nur beim Vergleich ignoriert. Im Export bleiben die Daten sichtbar."
  ],
  "Limit of 100 ignored areas reached.":[
    "Можно исключить до 100 областей.","Máximo de 100 zonas ignoradas.",
    "Limite de 100 áreas ignoradas.","Maximal 100 ignorierte Bereiche."
  ]
});
hints.ignore="Drag around a changing area. This does not hide data.";
const ignoreBar=document.createElement("div");
ignoreBar.className="group";
byId("compareNote").after(ignoreBar);
function ignoreButton(id,action){
  const button=document.createElement("button");
  button.id=id;
  button.onclick=action;
  ignoreBar.append(button);
  return button;
}
const ignoreToggle=ignoreButton("ignoreArea",()=>{
  drag=null;
  tool=tool==="ignore" ? "mask" : "ignore";
  update();
});
function dropIgnored(all){
  if(all)ignoredRegions.length=0;
  else ignoredRegions.pop();
  drag=null;
  tool="mask";
  differences=changedTiles();
  update();
}
const ignoreLast=ignoreButton("ignoreLast",()=>dropIgnored(false));
const ignoreClear=ignoreButton("ignoreClear",()=>dropIgnored(true));
const ignoreWarning=document.createElement("strong");
ignoreWarning.id="ignoreWarning";
ignoreWarning.className="note";
ignoreWarning.setAttribute("role","status");
ignoreBar.after(ignoreWarning);
ignoreToggle.setAttribute("aria-describedby","ignoreWarning");
function updateIgnoreControls(){
  const active=differences!==null && !!previous && canPoint();
  if(!active && tool==="ignore")tool="mask";
  ignoreBar.hidden=!active;
  ignoreToggle.textContent=translate("Ignore area");
  ignoreToggle.setAttribute("aria-pressed",tool==="ignore");
  ignoreToggle.disabled=ignoredRegions.length>=100;
  ignoreLast.hidden=ignoreClear.hidden=!ignoredRegions.length;
  ignoreLast.textContent=translate("Remove last");
  ignoreClear.textContent=translate("Clear all ({n})",{n:ignoredRegions.length});
  ignoreWarning.hidden=tool!=="ignore" && !ignoredRegions.length;
  ignoreWarning.textContent=translate(ignoreMessage);
}

function status(message, error = false) {
  byId("status").textContent = translate(message);
  byId("status").classList.toggle("error", error);
}

function outputName(name) {
  const clean = name.normalize("NFC").trim().replace(/\.(png|jpe?g|webp)$/i, "").replace(/[^\p{L}\p{N}._ -]/gu, "_");
  const stem = Array.from(clean).slice(0,90).join("").replace(/^[. ]+|[. ]+$/g, "");
  const reserved = /^(con|prn|aux|nul|com[1-9]|lpt[1-9]) *(?:\.|$)/i.test(stem);
  return shortStem(reserved ? "_" + stem : stem || "screenshot",240) + ".png";
}

function shortStem(input,limit){
  const enc=new TextEncoder();
  let bytes=0, out="";
  for(const ch of input.normalize("NFC")){
    bytes+=enc.encode(ch).length;
    if(bytes>limit)break;
    out+=ch;
  }
  return out;
}

function limits(width, height) {
  if (!width || !height || width > 10000 || height > 10000 || width * height > 20000000) {
    throw Error("Use an image up to 20 megapixels, at most 10,000 pixels per side.");
  }
}

function frame() {
  return layout.crop || { x: 0, y: 0, w: current.width, h: current.height };
}

function rect(a, b) {
  return {x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x-b.x), h: Math.abs(a.y-b.y)};
}

function paint(context, image, includePins=true) {
  context.drawImage(image, 0, 0);
  let number = 0;
  for (const layer of layout.layers) {
    if (!includePins || layer.kind !== "pin") continue;
    const radius = Math.max(12, Math.round(image.width / 60));
    context.fillStyle = "#1356c4";
    context.strokeStyle = "white";
    context.lineWidth = 3;
    context.beginPath();
    context.arc(layer.x, layer.y, radius, 0, 2 * Math.PI);
    context.fill();
    context.stroke();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "white";
    context.font = "bold " + Math.floor(radius * 1.1) + "px sans-serif";
    context.fillText(String(++number), layer.x, layer.y, radius * 1.7);
  }
  // Masks are painted last. No source pixels or editing layers go into the exported file.
  context.fillStyle = "#111820";
  for (const layer of layout.layers) {
    if (layer.kind === "mask") context.fillRect(layer.x, layer.y, layer.w, layer.h);
  }
}

// Compare only unmasked pixels inside the export area. The overlay never enters the PNG.
function changedTiles() {
  const area = frame();
  const tileSize = Math.max(24, Math.ceil(Math.max(area.w, area.h) / 55));
  const strip = document.createElement("canvas");
  strip.width = area.w;
  strip.height = tileSize;
  const target = strip.getContext("2d", {willReadFrequently:true});
  const changes = [];
  const reduce=previous?.scaledReference && byId("reduceNoise").checked;
  // Compare mean channel values in small blocks to discount subpixel antialiasing.
  function coarseChange(a,b,x,width,height){
    const block=6;
    let hits=0;
    for(let top=0;top<height;top+=block)for(let left=x;left<x+width;left+=block){
      const bottom=Math.min(height,top+block),right=Math.min(x+width,left+block);
      let r=0,g=0,blue=0,alpha=0;
      for(let y=top;y<bottom;y++)for(let col=left;col<right;col++){
        const i=(y*area.w+col)*4;
        r+=a[i]-b[i];g+=a[i+1]-b[i+1];blue+=a[i+2]-b[i+2];alpha+=a[i+3]-b[i+3];
      }
      if(Math.abs(r)+Math.abs(g)+Math.abs(blue)+Math.abs(alpha)>110*(right-left)*(bottom-top))hits++;
    }
    return hits>=Math.min(2,Math.ceil(width/block)*Math.ceil(height/block));
  }
  function pixels(image, y, height) {
    target.setTransform(1,0,0,1,0,0);
    target.clearRect(0,0,area.w,tileSize);
    target.translate(-area.x,-y);
    paint(target,image,false);
    // Clear both comparison buffers identically, including the alpha channel,
    // before either pixel or scaled-reference reduction. Never clear the preview.
    for(const box of ignoredRegions){
      if(box.y<y+height && box.y+box.h>y)target.clearRect(box.x,box.y,box.w,box.h);
    }
    return target.getImageData(0,0,area.w,height).data;
  }
  for (let y=area.y; y<area.y+area.h; y+=tileSize) {
    const height = Math.min(tileSize,area.y+area.h-y);
    const before = pixels(previous,y,height);
    const after = pixels(current,y,height);
    for (let x=0; x<area.w; x+=tileSize) {
      const width = Math.min(tileSize,area.w-x);
      if(reduce){
        if(coarseChange(before,after,x,width,height))changes.push({x:area.x+x,y,w:width,h:height});
        continue;
      }
      let count = 0;
      for (let row=0; row<height; row++) {
        const start = 4*(row*area.w+x);
        for (let i=start; i<start+width*4; i+=4) {
          const delta = Math.abs(before[i]-after[i]) + Math.abs(before[i+1]-after[i+1])
                      + Math.abs(before[i+2]-after[i+2]) + Math.abs(before[i+3]-after[i+3]);
          if (delta > 60) count++;
        }
      }
      if (count > width*height*0.015) changes.push({x:area.x+x,y,w:width,h:height});
    }
  }
  return changes;
}

function draw() {
  if (!current) return;
  const area = preview ? frame() : {x:0, y:0, w:current.width, h:current.height};
  screenCanvas.width = area.w;
  screenCanvas.height = area.h;
  ctx.translate(-area.x, -area.y);
  paint(ctx, comparing ? previous : current, differences===null);
  if (!preview && layout.crop) {
    const {x,y,w,h} = layout.crop;
    ctx.fillStyle = "rgba(12,32,28,.54)";
    ctx.beginPath();
    ctx.rect(0,0,current.width,current.height);
    ctx.rect(x,y,w,h);
    ctx.fill("evenodd");
    ctx.strokeStyle = "#1cb076";
    ctx.lineWidth = 3;
    ctx.strokeRect(x,y,w,h);
  }
  if (differences && !preview) {
    ctx.fillStyle = "rgba(255,172,40,.34)";
    ctx.strokeStyle = "#b95c02";
    ctx.lineWidth = 1;
    for (const {x,y,w,h} of differences) {
      ctx.fillRect(x,y,w,h);
      ctx.strokeRect(x,y,w,h);
    }
  }
  if (differences && !preview && !comparing && (ignoredRegions.length || drag?.tool==="ignore")) {
    const unit=screenCanvas.width/Math.max(1,screenCanvas.clientWidth);
    ctx.save();
    ctx.lineWidth=2*unit;
    ctx.setLineDash([6*unit,4*unit]);
    function outline({x,y,w,h}){
      ctx.strokeStyle="#fff";
      ctx.lineDashOffset=5*unit;
      ctx.strokeRect(x,y,w,h);
      ctx.strokeStyle="#6533b8";
      ctx.lineDashOffset=0;
      ctx.strokeRect(x,y,w,h);
    }
    for(const area of ignoredRegions)outline(area);
    if(drag?.tool==="ignore")outline(rect(drag.start,drag.end));
    ctx.restore();
  }
  if (!drag) screenCanvas.style.cursor = preview || comparing || loading ? "default" : "";
  if (drag && drag.tool!=="ignore" && !preview && !comparing) {
    // Keep the old mask opaque during the gesture. Commit only on pointerup.
    const box = drag.mask ? maskDestination(drag,drag.end) : rect(drag.start,drag.end);
    if (drag.mask) {
      ctx.fillStyle = "rgba(25,112,95,.5)";
      ctx.fillRect(box.x,box.y,box.w,box.h);
    }
    ctx.strokeStyle = "#f36a38";
    ctx.lineWidth = Math.max(2, 2 * screenCanvas.width / Math.max(1,screenCanvas.clientWidth));
    ctx.strokeRect(box.x,box.y,box.w,box.h);
  }
}

function update() {
  updateIgnoreControls();
  if(!preview || !byId("checked").checked || comparing) showCopyResult("");
  const blocked = !current || loading || comparing || Boolean(batch && batch.selected < 0);
  byId("zoom").disabled = !current || loading;
  byId("copy").disabled = blocked || !preview || !byId("checked").checked;
  byId("redo").disabled = blocked || !future.length || preview;
  byId("imageFile").multiple = !replacing;
  byId("templates").hidden = !current || !!batch;
  renderSlots(blocked || preview);
  flowUpdate(blocked);
  screenCanvas.hidden = !current || Boolean(batch && batch.selected<0);
  byId("empty").hidden = !!current;
  for (const btn of tools) {
    btn.disabled = blocked || preview;
    btn.setAttribute("aria-pressed", btn.dataset.tool === tool);
  }
  for (const id of ["open","sample","trySet"]) byId(id).disabled = loading || !!batch;
  byId("batch").disabled = blocked || !!batch;
  byId("queue").hidden = !batch;
  if (batch) {
    if (!batch.ready.size && batch.done.size && !batch.excluded.size) byId("progress").textContent = translate("Exported {n} of {total}", {n:batch.done.size, total:batch.files.length});
    byId("endSet").disabled = loading;
    for (const [i,button] of Array.from(byId("queueItems").children).entries()) {
      button.disabled = loading || batch.fresh || batch.excluded.has(i) || i === batch.selected;
      button.setAttribute("aria-pressed", i === batch.selected);
      const mark = batch.ready.has(i) ? "✓ " : batch.done.has(i) ? "✓ " : batch.failed.has(i) ? "⚠ " : "";
      button.textContent = mark + batch.files[i].name;
    }
  }
  for (const id of ["replace","load","save","preview","filename"]) byId(id).disabled = blocked;
  if (batch) {
    byId("replace").disabled = true;
    byId("load").disabled = true;
    byId("filename").disabled = true;
    if (batch.selected === -1) byId("preview").disabled = true;
  }
  byId("undo").disabled = blocked || !history.length || preview;
  byId("clearCrop").disabled = blocked || !layout.crop || preview;
  if (drag && (blocked || preview)) drag = null;
  byId("noiseOption").hidden=!(differences && previous?.scaledReference);
  byId("changes").disabled = !previous || blocked || preview;
  byId("changes").setAttribute("aria-pressed", differences !== null);
  byId("previous").disabled = !previous || loading || Boolean(batch && batch.selected<0);
  byId("current").disabled = !current || loading;
  byId("previous").setAttribute("aria-pressed", comparing);
  byId("current").setAttribute("aria-pressed", !comparing);
  byId("preview").textContent = translate(preview ? "Back to editing" : "Preview final crop");
  byId("checked").disabled = blocked || !preview;
  byId("export").disabled = blocked || !preview || !byId("checked").checked;
  byId("size").textContent = current ? frame().w + " × " + frame().h + " px" : "";
  byId("hint").textContent = translate(comparing ? "Previous image with the current layout" : preview ? "Final PNG preview" : hints[tool]);
  byId("compareNote").textContent = translate(previous ? "Compare the two releases with this layout." : "Replace with a same-size image to compare releases.");
  if (differences) {
    byId("compareNote").textContent = translate("{n} changed areas in the crop. Check mask positions manually.", {n:differences.length});
  }
  const list = byId("layers");
  list.replaceChildren();
  let pin = 0;
  for (const [index, layer] of layout.layers.entries()) {
    const row = document.createElement("div");
    row.className = "line";
    row.textContent = layer.kind === "pin" ? translate("Number") + " " + (++pin) : translate("Mask") + " " + (index+1) + " · " + layer.w + " × " + layer.h;
    const remove = document.createElement("button");
    remove.textContent = translate("Remove");
    remove.setAttribute("aria-label", translate("Remove") + " " + row.textContent);
    remove.disabled = blocked || preview;
    remove.onclick = () => change(() => layout.layers.splice(index,1));
    const adjust = document.createElement("button");
    adjust.textContent = translate("Adjust");
    adjust.disabled = blocked || preview;
    adjust.setAttribute("aria-label", translate("Adjust") + " " + row.textContent);
    const controls = document.createElement("div");
    controls.className = "group";
    controls.append(adjust,remove);
    row.append(controls);
    list.append(row);
    adjust.onclick = () => {
      const existing = row.nextElementSibling;
      const isOpen = existing?.classList.contains("adjustment");
      list.querySelector(".adjustment")?.remove();
      if (!isOpen) editPosition(row,index);
    };
  }
  draw();
  renderInspection(byId("signals").hidden ? [] : riskCache.ids);
  globalThis.renderClipping?.();
}

function editPosition(row,index) {
  const item = layout.layers[index];
  const form = document.createElement("form");
  form.className = "adjustment";
  const values = {};
  for (const [field,caption] of [["x","X"],["y","Y"],["w","Width"],["h","Height"]]) {
    if (!(field in item)) continue;
    const label = document.createElement("label");
    label.textContent = translate(caption);
    const input = document.createElement("input");
    input.type = "number";
    input.value = item[field];
    input.required = true;
    input.min = field === "x" || field === "y" ? 0 : 1;
    input.max = field === "x" || field === "w" ? current.width : current.height;
    label.append(input);
    form.append(label);
    values[field] = input;
  }
  const apply = document.createElement("button");
  apply.textContent = translate("Apply");
  form.append(apply);
  form.onsubmit = event => {
    event.preventDefault();
    const next = structuredClone(layout);
    for (const [field,input] of Object.entries(values)) next.layers[index][field] = input.valueAsNumber;
    try {
      checkLayout({...snapshot(), ...next});
      change(() => {layout = next;});
    } catch (error) {
      status(error.message, true);
    }
  };
  row.after(form);
  values.x.focus();
}

function resetReview() {
  preview = false;
  comparing = false;
  differences = null;
  drag = null;
  byId("checked").checked = false;
}

function change(edit) {
  byId("analysis").textContent="";
  if (batch) { batch.done.delete(batch.selected); batch.ready.delete(batch.selected); batch.saved=false; }
  dirty = true;
  future = [];
  history.push({layout:structuredClone(layout), name:byId("filename").value});
  if (history.length > 50) history.shift();
  edit();
  resetReview();
  status("Review the current image before export.");
  update();
}

function position(event) {
  const r = screenCanvas.getBoundingClientRect();
  const scale = (value, size, max) => Math.min(max, Math.max(0, Math.round(value * max / size)));
  return {x:scale(event.clientX-r.left,r.width,current.width), y:scale(event.clientY-r.top,r.height,current.height)};
}

// Use screen-space hit targets in both fit and 100% modes. Prefer a mask
// that actually contains the pointer over a nearby mask's outer handle.
function maskHit(event) {
  if (tool !== "mask" || event.shiftKey) return null;
  const r = screenCanvas.getBoundingClientRect();
  const sx = r.width / current.width, sy = r.height / current.height;
  const reach = event.pointerType === "touch" ? 11 : 6;
  let near = null;
  for (let i=layout.layers.length-1;i>=0;i--) {
    const m = layout.layers[i];
    if (m.kind !== "mask") continue;
    const x = event.clientX-r.left-m.x*sx, y = event.clientY-r.top-m.y*sy;
    const w = m.w*sx, h = m.h*sy;
    if (x < -reach || x > w+reach || y < -reach || y > h+reach) continue;
    const tx = Math.min(w/4,reach), ty = Math.min(h/4,reach);
    const edge = (y<ty ? "n" : y>h-ty ? "s" : "") + (x<tx ? "w" : x>w-tx ? "e" : "");
    const hit = {index:i,original:m,edge,cursor:edge ? edge+"-resize" : "move"};
    if (x>=0 && y>=0 && x<=w && y<=h) return hit;
    near ??= hit;
  }
  return near;
}

function maskDestination(gesture, point) {
  const {original:m,edge} = gesture.mask;
  const dx = point.x-gesture.start.x, dy = point.y-gesture.start.y;
  const clamp = (n,low,high)=>Math.max(low,Math.min(n,high));
  if (!edge) return {...m,
    x:clamp(m.x+dx,0,current.width-m.w),
    y:clamp(m.y+dy,0,current.height-m.h)};
  const x = edge.includes("w") ? clamp(m.x+dx,0,m.x+m.w-1) : m.x;
  const y = edge.includes("n") ? clamp(m.y+dy,0,m.y+m.h-1) : m.y;
  const right = edge.includes("e") ? clamp(m.x+m.w+dx,x+1,current.width) : m.x+m.w;
  const bottom = edge.includes("s") ? clamp(m.y+m.h+dy,y+1,current.height) : m.y+m.h;
  return {kind:"mask",x,y,w:right-x,h:bottom-y};
}

function canPoint() {
  return current && !preview && !comparing && !loading && (!batch || batch.selected>=0);
}

screenCanvas.onpointerdown = event => {
  if (!canPoint() || event.button !== 0 || drag || !event.isPrimary) return;
  const start = position(event);
  const mask = maskHit(event);
  screenCanvas.setPointerCapture(event.pointerId);
  drag = { start, end:start, id:event.pointerId, mask, tool };
  screenCanvas.style.cursor = mask?.cursor || "";
};
screenCanvas.onpointermove = event => {
  if (!drag) {
    if (canPoint()) screenCanvas.style.cursor = maskHit(event)?.cursor || "";
    return;
  }
  if (drag.id !== event.pointerId) return;
  drag.end = position(event);
  draw();
};
screenCanvas.onpointercancel = screenCanvas.onlostpointercapture = event => {
  if (drag?.id !== event.pointerId) return;
  drag = null;
  draw();
};
window.addEventListener("blur",()=>{
  if (drag) { drag=null; draw(); }
});
screenCanvas.onpointerup = event => {
  if (drag?.id !== event.pointerId) return;
  const gesture = drag;
  drag = null;
  if (!canPoint() || gesture.tool!==tool) return draw();
  const end = position(event);
  if (gesture.mask) {
    const {index,original} = gesture.mask;
    const next = maskDestination(gesture,end);
    if (layout.layers[index]!==original || ["x","y","w","h"].every(k=>next[k]===original[k])) return draw();
    return change(()=>{layout.layers[index]=next;});
  }
  const box = rect(gesture.start,end);
  if (tool === "pin") {
    end.x = Math.min(end.x, current.width-1);
    end.y = Math.min(end.y, current.height-1);
  }
  if (tool !== "pin" && (box.w < 2 || box.h < 2)) return draw();
  if (tool === "ignore") {
    if (!differences || !previous) return draw();
    tool="mask";
    if(ignoredRegions.length>=100)status("Limit of 100 ignored areas reached.",true);
    else {
      ignoredRegions.push(box);
      differences=changedTiles();
    }
    return update();
  }
  if (tool === "crop") return change(() => {layout.crop = box;});
  if (layout.layers.length >= 100) {
    status("Limit of 100 annotations reached.",true);
    return draw();
  }
  change(() => layout.layers.push(tool === "pin" ? {kind:"pin",...end} : {kind:"mask",...box}));
};

function sameSize(a,b) {
  return a.width === b.width && a.height === b.height;
}

function checkLayout(data) {
  if (data?.version !== 1 || !Array.isArray(data.layers) || data.layers.length > 100 || typeof data.name !== "string") {
    throw Error("Select a valid BatchVeil layout.");
  }
  if (!sameSize(current,data)) throw Error("Layout dimensions differ. Use the original window size and zoom.");
  function parseBox(box, kind) {
    if (!box || typeof box !== "object") throw Error("Invalid layout file.");
    const {x,y,w,h} = box;
    if (![x,y].every(Number.isInteger) || x < 0 || y < 0 || x > current.width || y > current.height) {
      throw Error("Annotation outside the image.");
    }
    if (kind === "pin") {
      if (x >= current.width || y >= current.height) throw Error("Annotation outside the image.");
      return {kind,x,y};
    }
    if (![w,h].every(Number.isInteger) || w < 1 || h < 1 || x+w > current.width || y+h > current.height) {
      throw Error("Invalid mask or crop.");
    }
    return kind === "crop" ? {x,y,w,h} : {kind,x,y,w,h};
  }
  return {
    crop: data.crop === null ? null : parseBox(data.crop,"crop"),
    layers: data.layers.map(layer => {
      if (!["pin","mask"].includes(layer?.kind)) throw Error("Unknown annotation type.");
      return parseBox(layer,layer.kind);
    })
  };
}

async function loadImage(blob,name,replace) {
  if (!["image/png","image/jpeg","image/webp"].includes(blob.type) || blob.size>30000000) {
    throw Error("Use a PNG, JPEG or WebP under 30 MB.");
  }
  let image;
  try { image = await createImageBitmap(blob); }
  catch { throw Error("Image could not be decoded."); }
  try {
    limits(image.width,image.height);
    if (replace && !sameSize(image,current)) throw Error("Size mismatch. Match the first image’s size and zoom, or use Open image to start over.");
  } catch (e) {
    image.close();
    throw e;
  }
  byId("analysis").textContent="";
  checkTransparency(image);
  if (batch) {
    if (current !== batch.reference) current?.close?.();
    previous = batch.reference;
  } else {
    previous?.close?.();
    previous = replace ? current : null;
  }
  if (!batch) {
    if(!replace){
      ignoredRegions.length=0;
      current?.close?.();
      layout = {crop:null,layers:[]};
    }
    byId("filename").value = outputName(name);
    history = [];
    future = [];
  }
  current = image;
  dirty = false;
  status(replace ? "Layout reapplied. Check every mask for shifted content." : "Drag over any details you need to hide.");
}

function download(blob,name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function fileAction(action) {
  return async () => {
    if (loading) return;
    loading = true;
    resetReview();
    update();
    try { await action(); }
    catch (e) { status(e.message,true); }
    finally { loading = false; update(); }
  };
}

byId("open").onclick = () => { if (!allowDiscard()) return; replacing = false; byId("imageFile").multiple=true; byId("imageFile").click(); };
byId("replace").onclick = () => { if (!allowDiscard()) return; replacing = true; byId("imageFile").multiple=false; byId("imageFile").click(); };
byId("imageFile").onchange = async () => {
  const input = byId("imageFile");
  const files = Array.from(input.files);
  const file = files[0];
  input.value = "";
  if (!replacing && files.length>1) return beginSeries(files);
  const replace=replacing; replacing=false;
  if (file) await fileAction(()=>loadImage(file,file.name,replace))();
};
byId("load").onclick = () => byId("layoutFile").click();
byId("layoutFile").onchange = fileAction(async () => {
  const input = byId("layoutFile");
  const file = input.files[0];
  input.value = "";
  if (!file) return;
  if (file.size > 64000) throw Error("Layout file is too large.");
  let data;
  try { data = JSON.parse(await file.text()); } catch { throw Error("Invalid layout file."); }
  const next = checkLayout(data);
  applyLayout(data, next);
});
byId("save").onclick = () => {
  const data = snapshot();
  const name = data.name;
  download(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}), name.slice(0,-4)+".json");
};
byId("export").onclick = async () => {
  if (!canExport()) return;
  const name = outputName(byId("filename").value);
  const selected = batch?.selected;
  const set = batch;
  loading = true;
  update();
  try {
    const blob=await new Promise(resolve=>screenCanvas.toBlob(resolve,"image/png"));
    if (!blob) return status("PNG export failed.",true);
    download(blob,name);
    if (set && selected >= 0) { set.done.add(selected); freezeTemplate(); }
    dirty = false;
    status(translate("Download requested for {name}", {name}));
  } catch {
    status("PNG export failed.",true);
  } finally {
    loading=false;
    update();
  }
};
byId("checked").onchange = update;
byId("zoom").onclick = () => {
  const zoom = screenCanvas.parentElement.classList.toggle("zoom");
  byId("zoom").setAttribute("aria-pressed", zoom);
  byId("zoom").textContent = zoom ? translate("Fit") : "100%";
};
const copyMessages={
  pending:"Copying PNG…",
  success:"PNG copied.",
  failed:"Copy failed. The original image may still be on the clipboard. Download the PNG instead."
};

function showCopyResult(state){
  const node=byId("copyResult");
  const text=state ? translate(copyMessages[state]) : "";
  if(node.textContent!==text)node.textContent=text;
  node.dataset.state=state;
}

// The clipboard may have changed elsewhere. Never read it to verify contents.
function clearCopySuccess(){
  if(byId("copyResult").dataset.state==="success")showCopyResult("");
}
window.addEventListener("blur",clearCopySuccess);
document.addEventListener("copy",clearCopySuccess);
document.addEventListener("cut",clearCopySuccess);
byId("copy").onclick = async () => {
  if (!canExport()) return;
  byId("single").open=true;
  showCopyResult("pending");
  loading = true;
  update();
  try {
    if(!navigator.clipboard?.write || !globalThis.ClipboardItem)throw Error("Clipboard unavailable");
    const png = new Promise((resolve,reject) => screenCanvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(Error("PNG export failed."));
    }, "image/png"));
    // A denied write may reject before the browser consumes the image promise.
    png.catch(()=>{});
    await navigator.clipboard.write([new ClipboardItem({"image/png":png})]);
    freezeTemplate();
    showCopyResult("success");
  } catch {
    showCopyResult("failed");
  } finally {
    loading = false;
    update();
  }
};
byId("reduceNoise").onchange=()=>{
  if(differences && previous?.scaledReference){differences=changedTiles();update();}
};
byId("changes").onclick = () => {
  differences = differences ? null : changedTiles();
  update();
};
byId("preview").onclick = () => {
  differences = null;
  preview = !preview;
  byId("checked").checked = false;
  update();
};
byId("previous").onclick = () => {resetReview(); comparing = true; update();};
byId("current").onclick = () => {resetReview(); update();};
function restore(from, to) {
  if (!from.length) return;
  byId("analysis").textContent="";
  if (batch) { batch.done.delete(batch.selected); batch.ready.delete(batch.selected); batch.saved=false; }
  to.push({layout, name:byId("filename").value});
  const state = from.pop();
  layout = state.layout;
  byId("filename").value = state.name;
  dirty = true;
  resetReview();
  update();
};
byId("undo").onclick = () => restore(history, future);
byId("redo").onclick = () => restore(future, history);
byId("clearCrop").onclick = () => change(() => {layout.crop=null;});
for (const btn of tools) btn.onclick = () => {tool=btn.dataset.tool;update();};

function reviewFile(index) {
  return fileAction(async () => {
    const file = batch.files[index];
    if (batch.selected >= 0) {
      batch.edits.set(batch.selected, {layout, history, future, dirty});
    }
    try {
      await loadImage(file, file.name, true);
    } catch (error) {
      if(!batch.ready.has(index))batch.failed.add(index);
      throw Error(file.name + " · " + translate(error.message));
    }
    batch.failed.delete(index);
    batch.selected = index;
    const state = batch.edits.get(index);
    layout = state?.layout || structuredClone(batch.template);
    history = state?.history || [];
    future = state?.future || [];
    dirty = state?.dirty || false;
    byId("filename").value = outputName(file.name);
    status(translate("Check all masks on {name} before exporting.", {name:file.name}));
  });
}

byId("batch").onclick = () => { if (allowDiscard()) byId("setFiles").click(); };
byId("setFiles").onchange = async () => {
  const input = byId("setFiles");
  const files = Array.from(input.files);
  input.value = "";
  if (!files.length) return;
  if (files.length > 30) return status("Choose up to 30 images per set.",true);
  const names = files.map(file => outputName(file.name).normalize("NFC").toLowerCase());
  if (new Set(names).size !== files.length) {
    return status("Duplicate output names. Include the language in each filename.",true);
  }
  return beginSeries(files,current);
};
async function startSet(files, fresh=false){
  byId("original").checked=false;
  byId("stable").checked=false; nameMode();
  byId("original").closest("details").open=false;
  byId("prefix").value="batchveil";
  byId("title").value="";
  byId("single").open=false;
  byId("autoScan").checked=false;
  batch = {files, fresh, excluded:new Set(), ready:new Map(), edits:new Map(), done:new Set(), failed:new Set(), selected:-1,
           template:structuredClone(layout), reference:current};
  const items = byId("queueItems");
  items.replaceChildren();
  files.forEach((file,index) => {
    const button = document.createElement("button");
    button.onclick = () => selectImage(index,false);
    items.append(button);
  });
  previous?.close?.();
  previous = null;
  if(fresh){batch.selected=0;update();}
  else await reviewFile(0)();
};
byId("endSet").onclick = () => {
  const othersDirty = [...batch.edits].some(([index,state]) => index !== batch.selected && state.dirty);
  if (othersDirty && !confirm(translate("Discard unsaved edits on other images?"))) return;
  if(batch.ready.size && !batch.saved && !confirm(translate("Discard reviewed images?")))return;
  if(previous!==current)previous?.close?.();
  previous=null;
  riskCache=null;
  byId("single").open=true;
  ignoredRegions.length=0;
  batch = null;
  byId("queueItems").replaceChildren();
  resetReview();
  status("Set closed.");
  update();
};

// Fictional workspace. The same geometry is used in each language.
function sample(version) {
  const page=document.createElement("canvas");
  page.width=1200;page.height=780;page.sampleVersion=version;
  const c=page.getContext("2d");
  const values={
    en:["Projects","People","Settings","Team access","Invite","Add member","People with access to the project","Pending invitation","Email","Role","Editor","Viewer","Owner","Members","Active","Design","Engineering","Marketing"],
    ru:["Проекты","Команда","Настройки","Доступ к проекту","Пригласить","Добавить","Кто может работать с проектом","Ждёт ответа","Почта","Роль","Редактор","Читатель","Владелец","Участники","В команде","Дизайн","Разработка","Маркетинг"],
    es:["Proyectos","Equipo","Ajustes","Acceso al proyecto","Invitar","Añadir","Personas con acceso al proyecto","Invitación pendiente","Correo","Rol","Editor","Lector","Propietario","Miembros","Activo","Diseño","Desarrollo","Marketing"],
    pt_BR:["Projetos","Equipe","Ajustes","Acesso ao projeto","Convidar","Adicionar","Pessoas com acesso ao projeto","Convite pendente","E-mail","Função","Editor","Leitor","Proprietário","Membros","Ativo","Design","Desenvolvimento","Marketing"],
    de:["Projekte","Team","Einstellungen","Projektzugriff","Einladen","Hinzufügen","Personen mit Zugriff auf das Projekt","Einladung offen","E-Mail","Rolle","Bearbeitung","Leserechte","Inhaber","Mitglieder","Aktiv","Design","Entwicklung","Marketing"]
  };
  const t=values[language]||values.en;
  const ink="#1c2a43",muted="#536281",line="#e1e6f0",blue="#334fbe";
  function box(x,y,w,h,fill,r=0){
    c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  function text(s,x,y,size,color=ink,weight=500,max=1100){
    c.font=weight+" "+size+"px system-ui";c.fillStyle=color;c.fillText(s,x,y,max);
  }
  function person(y,name,initials,col,group,role){
    box(331,y-28,42,42,col,21);
    text(initials,340,y,17,ink,670,26);
    text(name,389,y,21,ink,610);text(group,626,y,20,muted,470,220);
    text(role,940,y,20,ink,550,167);
  }
  box(0,0,1200,780,"#fff");
  box(0,0,238,780,"#1e2b47");
  box(34,35,34,34,"#a4baff",10);box(42,43,18,18,"#344887",9);
  text("Cove",82,63,34,"white",700);
  box(16,186,206,53,"#384b71",10);
  for(let i=0;i<3;i++)text(t[i],36,157+i*64,22,i===1?"white":"#c3d0eb",550,180);
  text("Studio   /   "+t[0]+"   /   Atlas",307,52,19,muted);
  box(260,75,930,1,line);
  text(t[3],308,157,43,ink,700,535);
  text(t[6],310,199,22,muted);
  box(922,119,210,56,version===1?"#7162c9":blue,11);
  text("+  "+t[version===1?4:5],945,155,22,"white",630,168);
  box(308,244,824,166,"#f0f3ff",16);
  box(330,266,10,10,"#b56517",5);
  text(t[7],352,278,20,"#814b19",610);
  text(t[8],610,318,17,muted,520);
  text(t[9],943,318,17,muted,520);
  text("Mira Costa",332,373,23,ink,630);
  text("mira@example.org",624,373,22,ink,500,266);
  text(t[version===1?11:10],943,373,21,blue,630,168);
  text(t[13]+"  ·  3",310,471,26,ink,650);
  box(310,494,821,1,line);
  person(543,"Alex Park","AP","#c9dafb",t[15],t[12]);
  box(330,574,779,1,line);
  person(617,"Sam Rivera","SR","#f7dfb4",t[16],t[10]);
  box(330,648,779,1,line);
  person(690,"Lina Wolf","LW","#d9c9f8",t[17],t[version===1?10:11]);
  return page;
}

function example() {
  ignoredRegions.length=0;
  byId("analysis").textContent="";
  current?.close?.();
  previous?.close?.();
  current=sample(2);
  checkTransparency(current);
  previous=sample(1);
  layout={
    crop:{x:264,y:78,w:914,h:646},
    layers:[{kind:"mask",x:609,y:339,w:292,h:48},{kind:"pin",x:883,y:145}]
  };
  dirty = false;
  byId("filename").value="team-access.png";
  history=[];
  future=[];
  resetReview();
  status("Example only. Compare Previous and Current, then preview the new image.");
  update();
}
byId("sample").onclick=()=>{ if (allowDiscard()) example(); };

async function start() {
  if (location.hash === "#capture" && globalThis.chrome?.runtime?.id) {
    await fileAction(async () => {
      const result = await chrome.runtime.sendMessage("take-capture");
      if (!result?.image) throw Error("Capture expired. Click the extension on the source tab again.");
      const image = new Image();
      image.src = result.image;
      await image.decode();
      limits(image.width,image.height);
      current = image;
      byId("filename").value = "screenshot.png";
      status("Visible tab captured. Load a layout or mark private details.");
    })();
  } else if (location.hash === "#unsupported" || location.hash === "#failed") {
    update();
    status("Open an ordinary web page and click the extension again, or import an image.", true);
  } else {
    example();
  }
}
function canExport() {
  return current && preview && !drag && !comparing && !loading &&
    (!batch || batch.selected >= 0) && byId("checked").checked;
}

function allowDiscard() {
  return !dirty || confirm(translate("Discard unsaved edits?"));
}

function snapshot() {
  return {
    version:1,
    name:outputName(byId("filename").value),
    width:current.width,
    height:current.height,
    ...layout
  };
}

function applyLayout(data, next) {
  change(() => {
    layout = next;
    byId("filename").value = outputName(data.name);
  });
}

function slotKey(index) {
  return "framecheck.layout.v1." + index;
}

function renderSlots(blocked) {
  const panel = byId("slots");
  panel.replaceChildren();
  if (!current || batch || !byId("templates").open) return;
  for (let i=1; i<=3; i++) {
    const row = document.createElement("div");
    row.className = "line";
    const caption = document.createElement("strong");
    const key = slotKey(i);
    let data;
    let raw;
    try {
      raw = localStorage.getItem(key);
      data = raw ? JSON.parse(raw) : null;
    } catch {
      caption.textContent = translate("Local storage unavailable.");
    }
    if (!caption.textContent) {
      caption.textContent = i + " · " + (data ? outputName(String(data.name)) : translate("Empty"));
    }
    row.append(caption);
    function control(text, action) {
      const button = document.createElement("button");
      button.textContent = translate(text);
      button.disabled = blocked;
      button.onclick = () => {
        try {
          if (localStorage.getItem(key) !== raw) {
            status("Layout changed in another tab. Try again.",true);
          } else {
            action();
          }
        } catch (error) {
          status(error.name === "Error" ? error.message : "Local storage unavailable.",true);
        }
        renderSlots(blocked);
      };
      row.append(button);
    }
    if (data) control("Apply", () => applyLayout(data,checkLayout(data)));
    control(data ? "Overwrite" : "Remember", () => {
      if (data && !confirm(translate("Overwrite this layout?"))) return;
      localStorage.setItem(key,JSON.stringify(snapshot()));
      status("Layout saved on this device.");
    });
    if (raw) control("Delete", () => {
      if (confirm(translate("Delete this layout?"))) localStorage.removeItem(key);
    });
    panel.append(row);
  }
}
byId("templates").ontoggle = update;
window.addEventListener("storage",update);
function editable(target) {
  return target instanceof Element && target.matches("input,select,textarea,[contenteditable=true]");
}

document.addEventListener("keydown",event => {
  if (event.defaultPrevented || event.isComposing || event.altKey || loading || document.querySelector("dialog[open]")) return;
  if ((event.metaKey || event.ctrlKey) && !event.shiftKey && event.code==="KeyC" && !event.target?.isContentEditable &&
      (!editable(event.target) || event.target===byId("checked")) &&
      !window.getSelection()?.toString() && canExport()) {
    event.preventDefault();
    if(!event.repeat)byId("copy").click();
    return;
  }
  if(editable(event.target))return;
  if (event.key === "Escape") {
    if (drag) {drag=null;draw();}
    else if (tool==="ignore") {tool="mask";update();}
    else if (preview || comparing) {resetReview();update();}
    return;
  }
  if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "z") return;
  event.preventDefault();
  byId(event.shiftKey ? "redo" : "undo").click();
});

window.addEventListener("beforeunload",event => {
  if(batch?.ready.size && !batch.saved){event.preventDefault();event.returnValue="";return;}
  if (!dirty && !batch?.edits.size) return;
  if (!dirty && !Array.from(batch.edits).some(([i,item]) => i !== batch.selected && item.dirty)) return;
  event.preventDefault();
  event.returnValue = "";
});

function openFile(file) {
  if (file && !batch && !loading && allowDiscard()) {
    fileAction(() => loadImage(file, file.name || "screenshot.png",false))();
  }
}

document.addEventListener("paste",event => {
  if (editable(event.target) || document.querySelector("dialog[open]")) return;
  const file = event.clipboardData?.files[0];
  if (!file) return;
  event.preventDefault();
  openFile(file);
});
document.addEventListener("dragover",event => event.preventDefault());
document.addEventListener("drop",event => {
  event.preventDefault();
  if(document.querySelector("dialog[open]"))return;
  const files = event.dataTransfer?.files;
  if (files?.length>1 && !batch && !loading) {
    if(allowDiscard())return beginSeries([...files]);
    return;
  }
  if (files?.length === 1 && !batch) openFile(files[0]);
  else status("Drop one file outside a set.", true);
});

function setLanguage(code) {
  byId("analysis").textContent="";
  language = code;
  if(!batch && current?.sampleVersion && previous?.sampleVersion){
    current=sample(current.sampleVersion);
    previous=sample(previous.sampleVersion);
    if(differences)differences=changedTiles();
  }
  showCopyResult(byId("copyResult").dataset.state || "");
  document.documentElement.lang = code.replace("_","-");
  byId("language").value = code;
  for (const [node,original] of labels) node.textContent = translate(original);
  for (const [node,original] of accessibility) node.setAttribute("aria-label",translate(original));
  if (byId("zoom").getAttribute("aria-pressed") === "true") byId("zoom").textContent=translate("Fit");
  status("");
  update();
}
const labels = [];
const accessibility = [];
for (const el of document.querySelectorAll("button,h1,h2,p,label,summary,footer,strong")) {
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) labels.push([node,node.textContent.trim()]);
  }
}
for (const el of document.querySelectorAll("[aria-label]")) accessibility.push([el,el.getAttribute("aria-label")]);
byId("language").onchange = e => {
  setLanguage(e.target.value);
  try {localStorage.setItem("framecheck.language",language);} catch {}
};
let preferred;
try { preferred=localStorage.getItem("framecheck.language"); } catch {}
const supported = ["en","ru","es","pt_BR","de"];
const system = navigator.language.startsWith("pt") ? "pt_BR" : navigator.language.split("-")[0];
const requested = new URLSearchParams(location.search).get("lang");
setLanguage([requested, preferred, system].find(code => supported.includes(code)) || "en");

setupFlow();
start().then(()=>{
  if(!location.hash && new URLSearchParams(location.search).get("example")==="set") byId("trySet").click();
});
