"use strict";

const byId = id => document.getElementById(id);
const screenCanvas = byId("screen");
const ctx = screenCanvas.getContext("2d");
const tools = document.querySelectorAll("[data-tool]");
const hints = {
  mask: "Drag to cover private details with a solid block.",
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

function status(message, error = false) {
  byId("status").textContent = translate(message);
  byId("status").classList.toggle("error", error);
}

function outputName(name) {
  const clean = name.trim().replace(/\.(png|jpe?g|webp)$/i, "").replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 90);
  const stem = clean.replace(/^[. ]+|[. ]+$/g, "");
  const reserved = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(stem);
  return (reserved ? "_" + stem : stem || "screenshot") + ".png";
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

function paint(context, image) {
  context.drawImage(image, 0, 0);
  let number = 0;
  for (const layer of layout.layers) {
    if (layer.kind !== "pin") continue;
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
  function pixels(image, y, height) {
    target.setTransform(1,0,0,1,0,0);
    target.clearRect(0,0,area.w,tileSize);
    target.translate(-area.x,-y);
    paint(target,image);
    return target.getImageData(0,0,area.w,height).data;
  }
  for (let y=area.y; y<area.y+area.h; y+=tileSize) {
    const height = Math.min(tileSize,area.y+area.h-y);
    const before = pixels(previous,y,height);
    const after = pixels(current,y,height);
    for (let x=0; x<area.w; x+=tileSize) {
      const width = Math.min(tileSize,area.w-x);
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
  paint(ctx, comparing ? previous : current);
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
  if (drag) {
    const box = rect(drag.start,drag.end);
    ctx.strokeStyle = "#f36a38";
    ctx.lineWidth = 3;
    ctx.strokeRect(box.x,box.y,box.w,box.h);
  }
}

function update() {
  const blocked = !current || loading || comparing || Boolean(batch && batch.selected < 0);
  byId("zoom").disabled = !current || loading;
  byId("copy").disabled = blocked || !preview || !byId("checked").checked;
  byId("redo").disabled = blocked || !future.length || preview;
  byId("templates").hidden = !current || !!batch;
  renderSlots(blocked || preview);
  screenCanvas.hidden = !current;
  byId("empty").hidden = !!current;
  for (const btn of tools) {
    btn.disabled = blocked || preview;
    btn.setAttribute("aria-pressed", btn.dataset.tool === tool);
  }
  for (const id of ["open","sample"]) byId(id).disabled = loading || !!batch;
  byId("batch").disabled = blocked || !!batch;
  byId("queue").hidden = !batch;
  if (batch) {
    byId("progress").textContent = translate("Exported {n} of {total}", {n:batch.done.size, total:batch.files.length});
    byId("endSet").disabled = loading;
    for (const [i,button] of Array.from(byId("queueItems").children).entries()) {
      button.disabled = loading || i === batch.selected;
      button.setAttribute("aria-pressed", i === batch.selected);
      const mark = batch.done.has(i) ? "✓ " : batch.failed.has(i) ? "⚠ " : "";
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
  byId("changes").disabled = !previous || blocked || preview;
  byId("changes").setAttribute("aria-pressed", differences !== null);
  byId("previous").disabled = !previous || loading;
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
    row.textContent = layer.kind === "pin" ? translate("Number") + " " + (++pin) : translate("Mask") + " · " + layer.w + " × " + layer.h;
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
  if (batch) batch.done.delete(batch.selected);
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

screenCanvas.onpointerdown = event => {
  if (!current || preview || comparing || loading || (batch && batch.selected < 0) || event.button !== 0 || drag) return;
  const start = position(event);
  screenCanvas.setPointerCapture(event.pointerId);
  drag = { start, end:start, id:event.pointerId };
};
screenCanvas.onpointermove = event => {
  if (drag?.id !== event.pointerId) return;
  drag.end = position(event);
  draw();
};
screenCanvas.onpointercancel = () => { drag = null; draw(); };
screenCanvas.onpointerup = event => {
  if (drag?.id !== event.pointerId) return;
  const end = position(event);
  const box = rect(drag.start,end);
  drag = null;
  if (tool === "pin") {
    end.x = Math.min(end.x, current.width-1);
    end.y = Math.min(end.y, current.height-1);
  }
  if (tool !== "pin" && (box.w < 2 || box.h < 2)) return draw();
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
  if (batch) {
    if (current !== batch.reference) current?.close?.();
    previous = batch.reference;
  } else {
    previous?.close?.();
    previous = replace ? current : null;
  }
  if (!replace) {
    current?.close?.();
    byId("filename").value = outputName(name);
    layout = {crop:null,layers:[]};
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

byId("open").onclick = () => { if (!allowDiscard()) return; replacing = false; byId("imageFile").click(); };
byId("replace").onclick = () => { if (!allowDiscard()) return; replacing = true; byId("imageFile").click(); };
byId("imageFile").onchange = fileAction(async () => {
  const input = byId("imageFile");
  const file = input.files[0];
  input.value = "";
  if (file) await loadImage(file,file.name,replacing);
});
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
byId("export").onclick = () => {
  if (!canExport()) return;
  const name = outputName(byId("filename").value);
  const selected = batch?.selected;
  const set = batch;
  loading = true;
  update();
  screenCanvas.toBlob(blob => {
    loading = false;
    update();
    if (!blob) return status("PNG export failed.",true);
    download(blob,name);
    if (set && selected >= 0) set.done.add(selected);
    dirty = false;
    status(translate("Download requested for {name}", {name}));
    update();
  }, "image/png");
};
byId("checked").onchange = update;
byId("zoom").onclick = () => {
  const zoom = screenCanvas.parentElement.classList.toggle("zoom");
  byId("zoom").setAttribute("aria-pressed", zoom);
  byId("zoom").textContent = zoom ? translate("Fit") : "100%";
};
byId("copy").onclick = async () => {
  if (!canExport()) return;
  loading = true;
  update();
  try {
    const png = new Promise((resolve,reject) => screenCanvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(Error("PNG export failed."));
    }, "image/png"));
    await navigator.clipboard.write([new ClipboardItem({"image/png":png})]);
    status("PNG copied.");
  } catch {
    status("Copy unavailable. Download the PNG instead.",true);
  } finally {
    loading = false;
    update();
  }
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
  if (batch) batch.done.delete(batch.selected);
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
      batch.failed.add(index);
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
  batch = {files, edits:new Map(), done:new Set(), failed:new Set(), selected:-1,
           template:structuredClone(layout), reference:current};
  const items = byId("queueItems");
  items.replaceChildren();
  files.forEach((file,index) => {
    const button = document.createElement("button");
    button.onclick = reviewFile(index);
    items.append(button);
  });
  previous?.close?.();
  previous = null;
  await reviewFile(0)();
};
byId("endSet").onclick = () => {
  const othersDirty = [...batch.edits].some(([index,state]) => index !== batch.selected && state.dirty);
  if (othersDirty && !confirm(translate("Discard unsaved edits on other images?"))) return;
  batch = null;
  byId("queueItems").replaceChildren();
  resetReview();
  status("Set closed.");
  update();
};

function sample(version) {
  const page = document.createElement("canvas");
  page.width=1200;
  page.height=780;
  const c=page.getContext("2d");
  function box(x,y,w,h,fill) {
    c.fillStyle=fill;
    c.fillRect(x,y,w,h);
  }
  function text(value,x,y,size,color="#203649",weight=500) {
    c.fillStyle=color;
    c.font=weight+" "+size+"px system-ui";
    c.fillText(value,x,y);
  }
  box(0,0,1200,780,"#fff");
  box(0,0,242,780,"#172a43");
  text("Cove",36,62,38,"white",700);
  for (const [i,label] of ["Overview","Projects","Members","Billing","Security"].entries()) {
    if (i===2) box(20,227,202,48,"#305072");
    text(label,43,145+57*i,21,i===2?"#fff":"#bdcde0");
  }
  text("Workspace   /   Settings",308,64,20,"#68788a");
  text("Team members",308,157,44,"#192e47",680);
  text("Manage access to the project library.",310,201,23,"#607082");
  box(922,119,210,56,version===1?"#345ac7":"#216248");
  text(version===1?"Invite":"Add member",951,155,22,"white",620);
  box(308,270,828,51,"#eff3f9");
  text("NAME",330,302,16);
  text("EMAIL",620,302,16);
  text("ACCESS",982,302,16);
  for (const [i,person] of ["Jules Park","Morgan Lee","Casey Diaz","Sam Ford"].entries()) {
    const y=380+i*86;
    text(person,330,y,22);
    text("member"+(i+1)+"@example.org",620,y,21,"#57657a");
    text(["Admin",version===1?"Guest":"Editor","Editor","Guest"][i],982,y,21);
    box(310,y+33,824,1,"#dae3eb");
  }
  text(version===1?"September release":"December release",310,741,18,"#68788a");
  return page;
}

function example() {
  current?.close?.();
  previous?.close?.();
  current=sample(2);
  previous=sample(1);
  layout={
    crop:{x:264,y:78,w:914,h:646},
    layers:[{kind:"mask",x:609,y:335,w:292,h:331},{kind:"pin",x:883,y:145}]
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
  if (editable(event.target) || event.altKey || loading) return;
  if (event.key === "Escape") {
    if (drag) {drag=null;draw();}
    else if (preview || comparing) {resetReview();update();}
    return;
  }
  if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "z") return;
  event.preventDefault();
  byId(event.shiftKey ? "redo" : "undo").click();
});

window.addEventListener("beforeunload",event => {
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
  if (editable(event.target)) return;
  const file = event.clipboardData?.files[0];
  if (!file) return;
  event.preventDefault();
  openFile(file);
});
document.addEventListener("dragover",event => event.preventDefault());
document.addEventListener("drop",event => {
  event.preventDefault();
  const files = event.dataTransfer?.files;
  if (files?.length === 1 && !batch) openFile(files[0]);
  else status("Drop one file outside a set.", true);
});

function setLanguage(code) {
  language = code;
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

start();
