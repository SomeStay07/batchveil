"use strict";

async function beginSeries(files,reference=null) {
  if(loading || batch || !files.length)return;
  if(files.length>30)return status("Choose up to 30 images per set.",true);
  let group;
  const remaining=[];
  const message=byId("status").textContent;
  const wasError=byId("status").classList.contains("error");
  loading=true;
  byId("single").inert=true;
  status("Checking image sizes…");
  update();
  try{
    group=await chooseGroup(files,reference,remaining);
    byId("status").textContent=message;
    byId("status").classList.toggle("error",wasError);
  }catch(e){status(e.message,true);}
  finally{byId("single").inert=false;loading=false;update();}
  if(!group?.length)return;
  if(reference)return startSet(group);
  return fileAction(async()=>{
    await loadImage(group[0],group[0].name,false);
    await startSet(group,true);
    if(remaining.length)assignSizes(remaining,current.width+"x"+current.height);
  })();
}

function flowUpdate(blocked) {
  sizeQueue();
  document.body.classList.toggle("series",!!batch);
  byId("guide").hidden=!!batch;
  byId("correct").hidden=!batch || !preview;
  byId("correct").disabled=loading;
  byId("scan").disabled=blocked || preview;
  byId("align").disabled=blocked || !!batch;
  byId("library").hidden=!current;
  byId("remember").disabled=blocked || preview;
  renderLibrary(blocked || preview);
  if(batch){
    const count=batch.ready.size;
    const total=batch.files.length-batch.excluded.size;
    const last=count+(batch.ready.has(batch.selected)?0:1)>=total;
    byId("autoScan").parentElement.hidden=last;
    byId("excluded").textContent=batch.excluded.size ? translate("Excluded · {n}",{n:batch.excluded.size}) : "";
    byId("exclude").hidden=!batch.failed.size || batch.failed.size>=total;
    byId("exclude").disabled=loading;
    const position=batch.selected+1-[...batch.excluded].filter(i=>i<batch.selected).length;
    byId("progress").textContent=batch.selected<0 ? translate("Choose a screenshot") :
      translate("Image {i} of {total} · Reviewed {n}",{i:position,n:count,total});
    byId("partial").hidden=!batch.overflow || !count || count===total;
    byId("partial").disabled=loading;
    byId("approve").hidden=count===total;
    byId("approve").disabled=blocked || !!drag;
    byId("approve").textContent=translate(preview ? (last?"Approve for ZIP":"Approve and continue") : "Review for ZIP");
    byId("archive").hidden=count!==total;
    byId("gallery").hidden=count!==total || count<2;
    byId("gallery").disabled=loading;
    byId("archive").disabled=loading || !!drag;
    byId("prefix").disabled=loading;
    byId("stable").disabled=loading;
    byId("original").disabled=loading || byId("stable").checked;
    byId("queue").classList.toggle("complete",count===total);
  }
  showRisk();
}

// Compare the narrow visible border of each mask with the reference.
// Changes near the edges are a review signal, not proof of a leak.
let riskCache;
function edgeMargin(height){
  return Math.min(256,Math.max(48,Math.round(height*2)));
}
function showRisk(){
  const target=byId("signals");
  target.hidden=true;
  if(!previous || !current || loading || previous===current){riskCache=null;return;}
  const key=JSON.stringify(layout.layers);
  if(riskCache?.image!==current || riskCache.ref!==previous || riskCache.key!==key){
    const canvas=document.createElement("canvas");
    canvas.width=96;canvas.height=12;
    const c=canvas.getContext("2d",{willReadFrequently:true});
    function strip(img,x,y,w,h){
      c.clearRect(0,0,96,12);
      c.drawImage(img,x,y,w,h,0,0,96,12);
      return c.getImageData(0,0,96,12).data;
    }
    const ids=[];
    layout.layers.forEach(({kind,x,y,w,h},i)=>{
      if(kind!=="mask")return;
      // Also check a nearby row. A field can jump beyond the 10px border.
      const m=edgeMargin(h);
      const near=[[x,y-10,w,10],[x,y+h,w,10],[x-10,y,10,h],[x+w,y,10,h]];
      const wider=[[x,y-m,w,m],[x,y+h,w,m],[x-m,y,m,h],[x+w,y,m,h]];
      const delta=box=>{
        const a=strip(previous,...box),b=strip(current,...box);
        let diff=0;
        for(let j=0;j<a.length;j+=4) if(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])>75)diff++;
        return diff;
      };
      // A neighbouring heading can change while the field is still in place.
      // Widen the search only when the covered region also changed substantially.
      // A displaced label may leave a nearly blank box even if the border stays clear.
      function detail(image){
        const pixels=strip(image,x,y,w,h);
        let edges=0;
        for(let j=4;j<pixels.length;j+=4){
          if(j%(4*canvas.width)===0)continue;
          if(Math.abs(pixels[j]-pixels[j-4])+Math.abs(pixels[j+1]-pixels[j-3])+
             Math.abs(pixels[j+2]-pixels[j-2])+Math.abs(pixels[j+3]-pixels[j-1])>90)edges++;
        }
        return edges;
      }
      const before=detail(previous);
      const lost=before>=18 && detail(current)<before/3;
      if(near.some(box=>delta(box)>12) || lost ||
        (delta([x,y,w,h])>canvas.width*canvas.height/8 && wider.some(box=>delta(box)>12)))ids.push(i+1);
    });
    riskCache={image:current,ref:previous,key,ids};
  }
  if(riskCache.ids.length){
    target.hidden=false;
    target.textContent=translate("Check mask edges · {ids}",{ids:riskCache.ids.join(", ")});
  }
}

function freezeTemplate(){
  if(batch?.fresh && batch.selected===0){
    batch.template=structuredClone(layout);
    batch.fresh=false;
  }
}

async function approveImage(event){
  if(event?.detail>1)return;
  if(!batch || comparing || loading || drag || batch.selected<0)return;
  if(!preview){byId("preview").click();return;}
  const index=batch.selected;
  loading=true;
  update();
  try{
    const blob=await new Promise(resolve=>screenCanvas.toBlob(resolve,"image/png"));
    if(!blob)throw Error("PNG export failed.");
    let size=blob.size;
    for(const [i,b] of batch.ready)if(i!==index)size+=b.size;
    if(size>150*1024*1024){
      batch.overflow=true;
      throw Error("ZIP too large. Use smaller sets.");
    }
    batch.ready.set(index,blob);
    batch.saved=false;
    freezeTemplate();
  }catch(e){status(e.message,true);return;}
  finally{loading=false;update();}
  const next=batch.files.findIndex((_,i)=>!batch.ready.has(i) && !batch.excluded.has(i));
  if(next<0){status("");byId("archive").focus();return;}
  await selectImage(next,true);
}

// Never silently skip scanning when navigating or recovering from a failed image.
async function selectImage(next,showPreview){
  if(!batch || loading || batch.excluded.has(next))return;
  await reviewFile(next)();
  if(batch?.selected!==next)return;
  if(!batch.ready.has(next) && byId("autoScan").checked){
    let success=false;
    await fileAction(async()=>{success=await scan();})();
    if(!success)return;
  }
  if(showPreview && batch?.selected===next && !preview)byId("preview").click();
}
Object.assign(phrases,{
  "ZIP settings changed. Download again.":["Настройки ZIP изменились. Скачайте архив заново.","Cambió el ZIP. Vuelve a descargarlo.","O ZIP mudou. Baixe de novo.","ZIP geändert. Erneut herunterladen."],
  "Stable names for documentation":["Постоянные имена для документации","Nombres estables para documentación","Nomes fixos para documentação","Stabile Namen für die Dokumentation"],
  "Keep the original filenames to reuse links, even if you reorder the images.":[
    "Не переименовывайте исходные файлы. Тогда ссылки на снимки останутся прежними, даже если вы поменяете их порядок.",
    "Conserva los nombres de los archivos originales para que los enlaces sigan funcionando al cambiar el orden.",
    "Mantenha os nomes dos arquivos de origem para preservar os links ao mudar a ordem.",
    "Behalte die ursprünglichen Dateinamen bei. Dann funktionieren die Links auch nach dem Umsortieren."],
  "Use different source filenames for stable links.":["Для постоянных ссылок нужны разные имена исходников.","Usa nombres de origen distintos.","Use nomes de origem diferentes.","Unterschiedliche Quelldateinamen verwenden."]
});
async function stableName(file){
  const key=file.name.normalize("NFC").toLowerCase();
  const bytes=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(key)));
  return "bv-"+Array.from(bytes.slice(0,10),b=>b.toString(16).padStart(2,"0")).join("")+".png";
}
function nameMode(){
  const stable=byId("stable").checked;
  byId("stableHelp").hidden=!stable;
  byId("original").disabled=stable;
  if(stable)byId("original").checked=false;
}
async function archive(partial=false){
  if(loading || drag || !batch || !batch.ready.size)return;
  if(partial){
    if(!batch.overflow || !confirm(translate("Download reviewed images only?")))return;
  }else if(batch.ready.size+batch.excluded.size!==batch.files.length)return;
  const prefix=outputName(byId("prefix").value||"batchveil").slice(0,-4);
  const original=byId("original").checked;
  const stable=byId("stable").checked;
  loading=true;
  update();
  try{
    const entries=Object.create(null);
    let number=0;
    for(const i of zipEntries(batch)){
      const file=batch.files[i];
      const name=stable ? await stableName(file) : prefix+"-"+String(++number).padStart(2,"0")+(original?"-"+outputName(file.name):".png");
      if(stable && entries[name])return status("Use different source filenames for stable links.",true);
      entries[shortStem(name.slice(0,-4),240)+".png"]=new Uint8Array(await batch.ready.get(i).arrayBuffer());
    }
    download(new Blob([fflate.zipSync(entries,{level:0})],{type:"application/zip"}),prefix+(partial?"-partial":"")+".zip");
    status("Download requested. Check your ZIP.");
    if(partial)return;
    batch.saved=true;
    dirty=false;
    for(const item of batch.edits.values())item.dirty=false;
  }catch{status("PNG export failed.",true);}
  finally{loading=false;update();}
}

const libraryKey="batchveil.templates.v1.";
Object.assign(phrases,{
  "Recent templates for this size":["Недавние шаблоны для этого размера","Plantillas recientes para este tamaño","Modelos recentes para este tamanho","Letzte Vorlagen für diese Größe"],
  "Incompatible template":["Несовместимый шаблон","Plantilla incompatible","Modelo incompatível","Inkompatible Vorlage"]
});

// A schematic from checkLayout's validated geometry. Never read a bitmap,
// insert untrusted SVG strings or store thumbnails alongside templates.
function templateDiagram(button,template){
  const ns="http://www.w3.org/2000/svg";
  const svg=document.createElementNS(ns,"svg");
  const {width,height}=current;
  svg.setAttribute("viewBox","0 0 "+width+" "+height);
  svg.setAttribute("aria-hidden","true");
  svg.setAttribute("focusable","false");
  function mark(tag,attrs){
    const node=document.createElementNS(ns,tag);
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
    svg.append(node);
  }
  function box({x,y,w,h},type){
    mark("rect",{x,y,width:w,height:h,class:type});
  }
  const full={x:0,y:0,w:width,h:height};
  box(full,"diagram-sheet");
  box(template.crop || full,"diagram-output");
  let pins=0,masks=0;
  for(const layer of template.layers){
    if(layer.kind!=="pin")continue;
    pins++;
    mark("circle",{cx:layer.x,cy:layer.y,r:Math.max(width,height)/23,class:"diagram-pin"});
  }
  for(const layer of template.layers){
    if(layer.kind!=="mask")continue;
    masks++;
    box(layer,"diagram-mask");
  }
  if(template.crop)box(template.crop,"diagram-crop");
  const info=[translate("Mask")+" × "+masks,translate("Number")+" × "+pins];
  if(template.crop)info.push(translate("Crop")+" "+template.crop.w+" × "+template.crop.h);
  button.setAttribute("aria-description",info.join(", "));
  button.title=info.join(" · ");
  button.prepend(svg);
}

function renderLibrary(blocked){
  let recent=byId("recentTemplates");
  if(!recent){
    recent=document.createElement("div");
    recent.id="recentTemplates";
    recent.setAttribute("role","group");
    byId("scan").before(recent);
  }
  recent.hidden=true;
  recent.replaceChildren();
  const list=byId("catalog");
  list.replaceChildren();
  const open=byId("library").open;
  // The initial sample is a generated canvas, not a user-selected image.
  if(!current || (!open && (blocked || current instanceof HTMLCanvasElement || batch?.example)))return;
  const heading=document.createElement("p");
  heading.className="note";
  heading.textContent=translate("Recent templates for this size");
  recent.setAttribute("aria-label",heading.textContent);
  const buttons=document.createElement("div");
  buttons.className="pair";
  try{
    const entries=[];
    for(const key of Object.keys(localStorage)){
      if(!key.startsWith(libraryKey))continue;
      const raw=localStorage.getItem(key);
      if(raw===null)continue;
      let next=null,used=0;
      try{
        const data=JSON.parse(raw);
        next=checkLayout(data);
        if(Number.isSafeInteger(data.usedAt))used=data.usedAt;
      }catch{ /* Keep broken entries deletable in the full library. */ }
      if(open || next)entries.push({key,raw,next,used});
    }
    if(open)entries.sort((a,b)=>Number(!!b.next)-Number(!!a.next) || a.key.localeCompare(b.key));
    else entries.sort((a,b)=>b.used-a.used || a.key.localeCompare(b.key));
    for(const {key,raw,next} of open?entries:entries.slice(0,3)){
      function unchanged(){
        if(localStorage.getItem(key)===raw)return true;
        update();
        status("Layout changed in another tab. Try again.",true);
        return false;
      }
      const use=document.createElement("button");
      use.textContent=key.slice(libraryKey.length);
      use.disabled=blocked || !next;
      if(!next)use.title=translate("Incompatible template");
      use.onclick=()=>{
        try{
          if(!unchanged())return;
          const data=JSON.parse(raw);
          const checked=checkLayout(data);
          // A full storage quota must not prevent applying an existing template.
          try{localStorage.setItem(key,JSON.stringify({...data,usedAt:Date.now()}));}
          catch{ /* Recency is optional. */ }
          change(()=>{layout=checked;});
        }catch{status("Local storage unavailable.",true);}
      };
      if(!open){
        templateDiagram(use,next);
        buttons.append(use);
        continue;
      }
      const row=document.createElement("div"),remove=document.createElement("button");
      remove.textContent=translate("Delete");
      row.className="pair";
      remove.disabled=blocked;
      remove.onclick=()=>{
        try{
          if(confirm(translate("Delete this layout?")) && unchanged()){
            localStorage.removeItem(key);
            update();
          }
        }catch{status("Local storage unavailable.",true);}
      };
      row.append(use,remove);
      list.append(row);
    }
    if(buttons.childElementCount){
      recent.append(heading,buttons);
      recent.hidden=false;
    }
  }catch{
    if(open)list.textContent=translate("Local storage unavailable.");
  }
}

function localRead(input){
  if(location.protocol==="file:")return fileRead(input);
  return new Promise((resolve,reject)=>{
    const worker=new Worker("recognize.js");
    const stop=()=>{clearTimeout(timer);worker.terminate();};
    const fail=()=>{stop();reject(Error("Scan failed. Check manually."));};
    const timer=setTimeout(fail,60000);
    worker.onerror=fail;
    worker.onmessage=e=>{if(!e.data)return fail();stop();resolve(e.data);};
    worker.postMessage(input,[input.pixels.buffer]);
  });
}
async function fileRead(input){
  for(const path of ["vendor/core.js","vendor/eng.js","vendor/rus.js","recognize.js"]){
    if(document.querySelector('script[src="'+path+'"]'))continue;
    await new Promise((resolve,reject)=>{
      const s=document.createElement("script");s.src=path;s.onload=resolve;s.onerror=reject;document.head.append(s);
    });
  }
  return recognize(input);
}

// Inspect alpha in strips so large captures don't require a second full pixel buffer.
function checkTransparency(image){
  const strip=document.createElement("canvas");
  strip.width=image.width;
  strip.height=Math.min(128,image.height);
  const c=strip.getContext("2d",{willReadFrequently:true});
  byId("dark").checked=false;
  screenCanvas.style.backgroundColor="";
  byId("contrast").hidden=true;
  for(let y=0;y<image.height;y+=strip.height){
    const h=Math.min(strip.height,image.height-y);
    c.clearRect(0,0,image.width,h);
    c.drawImage(image,0,y,image.width,h,0,0,image.width,h);
    const data=c.getImageData(0,0,image.width,h).data;
    for(let i=3;i<data.length;i+=4)if(data[i]<255){
      byId("contrast").hidden=false;
      screenCanvas.style.backgroundColor="white";
      return;
    }
  }
}

async function scan(){
  const w=current.width,h=current.height;
  const note=byId("analysis");
  note.textContent=translate("Scanning locally…");
  const canvas=document.createElement("canvas");
  canvas.width=w;canvas.height=h;
  const c=canvas.getContext("2d");
  c.fillStyle="white";c.fillRect(0,0,w,h);c.drawImage(current,0,0);
  try{
    const result=await localRead({pixels:c.getImageData(0,0,w,h).data,w,h});
    if(!byId("contrast").hidden){
      // Isolate small transparent panels for sparse OCR. Otherwise the surrounding
      // inverted page can make an entire line disappear from recognition.
      c.clearRect(0,0,w,h);
      c.drawImage(current,0,0);
      let left=w,top=h,right=0,bottom=0;
      for(let y=0;y<h;y+=128){
        const strip=c.getImageData(0,y,w,Math.min(128,h-y)).data;
        for(let i=3;i<strip.length;i+=4)if(strip[i]<240){
          const n=i>>2,px=n%w,py=y+Math.floor(n/w);
          left=Math.min(left,px);right=Math.max(right,px+1);
          top=Math.min(top,py);bottom=Math.max(bottom,py+1);
        }
      }
      if(right-left<64||bottom-top<24){left=top=0;right=w;bottom=h;}
      c.fillStyle="black";
      c.fillRect(0,0,w,h);
      c.drawImage(current,0,0);
      // Invert the second pass to give light lettering a white OCR background.
      const pixels=c.getImageData(left,top,right-left,bottom-top).data;
      for(let i=0;i<pixels.length;i+=4){
        pixels[i]=255-pixels[i];pixels[i+1]=255-pixels[i+1];pixels[i+2]=255-pixels[i+2];
      }
      const dark=await localRead({pixels,w:right-left,h:bottom-top});
      for(const b of dark.masks){b.x+=left;b.y+=top;}
      dark.edges=dark.edges.map(([x,y])=>[x+left,y+top]);
      for(const b of dark.masks)if(!result.masks.some(a=>b.x>=a.x && b.y>=a.y && b.x+b.w<=a.x+a.w && b.y+b.h<=a.y+a.h))result.masks.push(b);
      result.edges.push(...dark.edges);
    }
    const masks=result.masks.filter(b=>!layout.layers.some(a=>a.kind==="mask" && b.x>=a.x && b.y>=a.y && b.x+b.w<=a.x+a.w && b.y+b.h<=a.y+a.h));
    if(masks.length+layout.layers.length>100)throw Error();
    if(masks.length)change(()=>layout.layers.push(...masks));
    status("");
    note.textContent=translate("Added {n} masks. Check for misses.",{n:masks.length});
    if(result.edges.length)note.textContent+=" "+translate("Possible clipped text at {points}",{points:result.edges.slice(0,5).map(a=>a.join("×")).join(", ")});
    return true;
  }catch{note.textContent=translate("Scan failed. Check manually.");return false;}
}

function invalidateArchive(){
  if(!batch || !batch.saved)return;
  batch.saved=false;
  status("ZIP settings changed. Download again.");
  sizeQueue();
}
function setupFlow(){
  byId("stable").onchange=()=>{nameMode();invalidateArchive();};
  byId("original").onchange=invalidateArchive;
  byId("prefix").oninput=invalidateArchive;
  byId("gallery").onclick=showGallery;
  byId("dark").onchange=()=>{
    screenCanvas.style.backgroundColor=byId("dark").checked?"#14191c":"white";
  };
  byId("trySet").onclick=()=>{
    if(!allowDiscard())return;
    fileAction(async()=>{
      example();
      const files=await Promise.all([1,2].map(async n=>{
        const blob=await new Promise(resolve=>sample(n).toBlob(resolve));
        if(!blob)throw Error("PNG export failed.");
        return new File([blob],"team-"+n+".png",{type:"image/png"});
      }));
      await loadImage(files[0],files[0].name,true);
      byId("filename").value=files[0].name;
      await startSet(files,true);
      batch.example=true;
      preview=true;
    })();
  };
  byId("correct").onclick=()=>byId("preview").click();
  byId("approve").onclick=approveImage;
  byId("exclude").onclick=()=>{
    if(!confirm(translate("Exclude {n} failed files from ZIP?",{n:batch.failed.size})))return;
    for(const i of batch.failed)batch.excluded.add(i);
    batch.failed.clear();
    update();
    const next=batch.files.findIndex((_,i)=>!batch.ready.has(i) && !batch.excluded.has(i));
    if(next>=0 && next!==batch.selected)return selectImage(next,true);
  };
  byId("archive").onclick=()=>archive();
  byId("partial").onclick=()=>archive(true);
  byId("scan").onclick=fileAction(async()=>{if(batch)byId("autoScan").checked=true;await scan();});
  byId("library").ontoggle=update;
  byId("remember").onclick=()=>{
    const title=byId("title").value.trim();
    if(!title)return byId("title").focus();
    try{
      const key=libraryKey+title;
      if(localStorage.getItem(key) && !confirm(translate("Overwrite this layout?")))return;
      localStorage.setItem(key,JSON.stringify({...snapshot(),name:"template.png",usedAt:Date.now()}));
      byId("title").value="";
      update();
    }catch{status("Local storage unavailable.",true);}
  };
  byId("align").onclick=()=>byId("baseline").click();
  byId("baseline").onchange=fileAction(async()=>{
    const file=byId("baseline").files[0];
    byId("baseline").value="";
    if(!file)return;
    if(!["image/png","image/jpeg","image/webp"].includes(file.type) || file.size>30000000)
      throw Error("Use a PNG, JPEG or WebP under 30 MB.");
    let image;
    try{image=await createImageBitmap(file);}catch{throw Error("Image could not be decoded.");}
    try{
      limits(image.width,image.height);
      const canvas=document.createElement("canvas");
      canvas.width=current.width;canvas.height=current.height;
      canvas.getContext("2d").drawImage(image,0,0,canvas.width,canvas.height);
      previous?.close?.();
      previous=canvas;
      canvas.scaledReference=!sameSize(current,image);
      byId("reduceNoise").checked=canvas.scaledReference;
      differences=changedTiles();
      status(image.width+" × "+image.height+" → "+current.width+" × "+current.height);
    }finally{image.close();}
  });
}
