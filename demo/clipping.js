"use strict";

Object.assign(phrases, {
  "Check button labels": ["Проверить текст кнопок","Revisar texto de botones","Verificar textos dos botões","Schaltflächentexte prüfen"],
  "Possible clipping · button centers (x, y) in original pixels": [
    "Возможно, текст обрезан. Центры кнопок (x, y) в пикселях исходного снимка",
    "Posible recorte. Centros de botones (x, y) en píxeles originales",
    "Possível corte. Centros dos botões (x, y) em pixels da imagem original",
    "Text eventuell abgeschnitten. Schaltflächenmitten (x, y) in Originalpixeln"
  ],
  "No obvious clipping found. Check labels manually.": [
    "Явных признаков обрезки нет. Проверьте надписи вручную.",
    "Sin recortes evidentes. Comprueba los textos manualmente.",
    "Nenhum corte evidente. Confira os textos manualmente.",
    "Keine offensichtlichen Kürzungen. Texte manuell prüfen."
  ],
  "Check unavailable. Review labels manually.": [
    "Проверка недоступна. Просмотрите надписи вручную.",
    "Revisión no disponible. Comprueba los textos manualmente.",
    "Verificação indisponível. Confira os textos manualmente.",
    "Prüfung nicht verfügbar. Texte manuell prüfen."
  ]
});

// Look for a single line of dense, contrasting strokes that nearly fills a
// solid button. This is a geometry hint only. No text is read or retained.
function buttonLabelRisks(image) {
  const scale=Math.min(1,1600/Math.max(image.width,image.height));
  const w=Math.max(1,Math.round(image.width*scale));
  const h=Math.max(1,Math.round(image.height*scale));
  const canvas=document.createElement("canvas");
  canvas.width=w;
  canvas.height=h;
  const c=canvas.getContext("2d");
  c.drawImage(image,0,0,w,h);
  const pixels=c.getImageData(0,0,w,h).data;
  const seen=new Uint8Array(w*h), stack=new Int32Array(w*h);
  const results=[];
  let r,g,b,top;
  function distance(i){
    const j=i*4;
    return Math.max(Math.abs(r-pixels[j]),Math.abs(g-pixels[j+1]),Math.abs(b-pixels[j+2]));
  }
  function visit(i){
    if(seen[i] || pixels[i*4+3]<230 || distance(i)>16)return;
    seen[i]=1;
    stack[top++]=i;
  }
  for(let seed=0;seed<w*h;seed++){
    if(seen[seed] || pixels[seed*4+3]<230)continue;
    r=pixels[seed*4];g=pixels[seed*4+1];b=pixels[seed*4+2];
    let left=w,right=0,start=h,end=0,area=0;
    top=0;
    visit(seed);
    while(top){
      const i=stack[--top], x=i%w, y=(i/w)|0;
      left=Math.min(left,x);right=Math.max(right,x);
      start=Math.min(start,y);end=Math.max(end,y);
      area++;
      if(x)visit(i-1);
      if(x<w-1)visit(i+1);
      if(y)visit(i-w);
      if(y<h-1)visit(i+w);
    }
    const width=right-left+1, height=end-start+1;
    if(height<15 || width<48 || width<1.7*height || width>16*height ||
       area<width*height*0.60 || area>width*height*0.99 ||
       (left===0 && right===w-1))continue;

    // Ignore rounded corners and thin outlines. Project ink onto columns.
    let first=width,last=-1,groups=0,ink=0,previousInk=false;
    const inset=Math.ceil(height*0.04);
    for(let x=inset;x<width-inset;x++){
      let count=0;
      for(let y=Math.floor(height*0.28);y<Math.ceil(height*0.72);y++){
        const i=(start+y)*w+left+x;
        if(pixels[i*4+3]>=210 && distance(i)>65)count++;
      }
      const occupied=count>=Math.max(2,height*0.065);
      if(occupied){
        first=Math.min(first,x);
        last=x;
        ink+=count;
        if(!previousInk)groups++;
      }
      previousInk=occupied;
    }
    const leftGap=first,rightGap=width-last-1;
    if(groups>=5 && ink>width*height*0.035 && ink<width*height*0.26 &&
       last-first>=width*0.80 && Math.min(leftGap,rightGap)<height*0.30 &&
       Math.max(leftGap,rightGap)<height*0.68){
      results.push([Math.round((left+width/2)*image.width/w),Math.round((start+height/2)*image.height/h)]);
    }
  }
  return results;
}

globalThis.renderClipping=(()=>{
  const check=document.createElement("button");
  const report=document.createElement("p");
  check.id="checkClipping";
  check.type="button";
  check.setAttribute("aria-controls","clippingReport");
  report.id="clippingReport";
  report.className="note";
  report.setAttribute("role","status");
  byId("analysis").after(check,report);
  let source=null, findings;
  check.onclick=()=>{
    if(check.disabled)return;
    source=current;
    try{findings=buttonLabelRisks(current);}
    catch{findings=null;}
    renderClipping();
  };
  return ()=>{
    if(source!==current){source=null;findings=undefined;}
    check.disabled=!current || loading || comparing || Boolean(batch && batch.selected<0);
    check.textContent=translate("Check button labels");
    report.hidden=check.disabled || findings===undefined;
    report.textContent=report.hidden ? "" : findings===null ?
      translate("Check unavailable. Review labels manually.") :
      findings.length ? translate("Possible clipping · button centers (x, y) in original pixels")+" · "+
        findings.map(([x,y])=>"("+x+", "+y+")").join(", ") :
        translate("No obvious clipping found. Check labels manually.");
  };
})();
renderClipping();
