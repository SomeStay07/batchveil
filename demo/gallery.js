"use strict";
Object.assign(phrases,{
  "Check ZIP order":["Проверить порядок в ZIP","Revisar el orden del ZIP","Conferir ordem no ZIP","ZIP-Reihenfolge prüfen"],
  "Move earlier":["На шаг назад","Mover antes","Mover para antes","Nach vorne"],
  "Move later":["На шаг вперёд","Mover después","Mover para depois","Nach hinten"],
  "Order in ZIP":["Порядок в ZIP","Orden en el ZIP","Ordem no ZIP","Reihenfolge im ZIP"],
  "Apply order":["Сохранить порядок","Aplicar orden","Aplicar ordem","Reihenfolge übernehmen"],
  "Reorder the PNGs in the ZIP. This won’t change the order in the editor.":[
    "Меняйте порядок стрелками. В редакторе снимки останутся на своих местах.",
    "Usa las flechas para ordenar los PNG del ZIP. El orden en el editor no cambia.",
    "Use as setas para ordenar os PNGs no ZIP. A ordem no editor continua a mesma.",
    "Mit den Pfeilen änderst du nur die Reihenfolge im ZIP."]
});

function zipEntries(set){
  return (set.order || [...set.files.keys()]).filter(i=>!set.excluded.has(i) && set.ready.has(i));
}

// Generate bounded thumbnails sequentially from approved PNGs only.
async function showGallery(){
  const set=batch;
  if(!set || loading || set.ready.size+set.excluded.size!==set.files.length)return;
  const order=zipEntries(set);
  const el=(parent,tag,text)=>{
    const node=document.createElement(tag);
    if(text)node.textContent=translate(text);
    parent.append(node);
    return node;
  };
  const dialog=el(document.body,"dialog");
  dialog.id="zipGallery";
  dialog.setAttribute("aria-labelledby","zipTitle");
  el(dialog,"h2","Order in ZIP").id="zipTitle";
  el(dialog,"p","Reorder the PNGs in the ZIP. This won’t change the order in the editor.").className="note";
  const list=el(dialog,"div");
  list.id="zipGrid";
  const bar=el(dialog,"div");
  bar.className="pair";
  el(bar,"button","Cancel").onclick=()=>dialog.close();
  const apply=el(bar,"button","Apply order");
  apply.className="primary";
  apply.onclick=()=>{
    if(batch===set && order.some((i,n)=>i!==zipEntries(set)[n])){
      set.order=order;
      if(set.saved)invalidateArchive();
      else status("Order in ZIP");
    }
    dialog.close();
  };
  dialog.onclose=()=>dialog.remove();
  const cards=new Map();
  function render(){
    for(const [index,i] of order.entries()){
      const {card,label,back,forward}=cards.get(i);
      label.textContent=String(index+1).padStart(2,"0");
      for(const [btn,delta,key] of [[back,-1,"Move earlier"],[forward,1,"Move later"]]){
        const to=index+delta;
        btn.disabled=to<0||to>=order.length;
        btn.setAttribute("aria-label",translate(key)+" · "+label.textContent);
        btn.onclick=()=>{
          [order[index],order[to]]=[order[to],order[index]];
          render();
          (btn.disabled?(btn===back?forward:back):btn).focus();
        };
      }
      list.append(card);
    }
  }
  for(const i of order){
    const card=el(list,"div");
    const canvas=el(card,"canvas");
    canvas.width=300;canvas.height=170;
    const controls=el(card,"div");
    const back=el(controls,"button","←"),label=el(controls,"strong"),forward=el(controls,"button","→");
    cards.set(i,{card,canvas,label,back,forward});
  }
  render();
  dialog.showModal();
  for(const [i,{canvas}] of cards){
    if(!dialog.open)return;
    try{
      const img=await createImageBitmap(set.ready.get(i));
      try{
        const scale=Math.min(canvas.width/img.width,canvas.height/img.height);
        const w=img.width*scale,h=img.height*scale;
        canvas.getContext("2d").drawImage(img,(300-w)/2,(170-h)/2,w,h);
        canvas.dataset.loaded="true";
      }finally{img.close();}
    }catch{
      if(dialog.open){dialog.close();status("Image could not be decoded.",true);}
      return;
    }
  }
}
