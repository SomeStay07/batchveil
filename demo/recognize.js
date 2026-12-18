"use strict";
// Never pass recognized text to the UI or storage.
async function recognize({pixels,w,h}) {
  const engine=await TesseractCore({wasmBinary:Uint8Array.from(atob(self.ocrWasm),c=>c.charCodeAt(0)),print:()=>{},printErr:()=>{}});
  engine.FS.writeFile('/eng.traineddata',fflate.gunzipSync(Uint8Array.from(atob(self.engData),c=>c.charCodeAt(0))));
  engine.FS.writeFile('/rus.traineddata',fflate.gunzipSync(Uint8Array.from(atob(self.rusData),c=>c.charCodeAt(0))));
  const api=new engine.TessBaseAPI();
  const ptr=engine._malloc(pixels.length);
  try {
    if(!ptr || api.Init('/','eng+rus',1)) throw Error('OCR');
    engine.HEAPU8.set(pixels,ptr);
    api.SetImage(ptr,w,h,4,w*4);
    api.SetPageSegMode(11);
    if(api.Recognize(null)) throw Error('OCR');
    return analyzeWords(api.GetTSVText(0),w,h);
  } finally {
    api.End();
    engine.destroy(api);
    engine._free(ptr);
  }
}
function analyzeWords(tsv,w,h){
  const lines=new Map(), masks=[], edges=[];
  for(const row of tsv.split('\n')){
    const cols=row.split('\t');
    if(cols[0]!=='5'||!cols[11]?.trim())continue;
    const [x,y,a,b]=cols.slice(6,10).map(Number);
    const word={x,y,r:x+a,d:y+b,text:cols[11].trim()};
    const id=cols.slice(1,5).join('.');
    if(!lines.has(id))lines.set(id,[]);
    lines.get(id).push(word);
    if(x<=3||y<=3||x+a>=w-3||y+b>=h-3||/(?:…|\.{3})$/.test(word.text))edges.push([x,y]);
  }
  const cells=[];
  for(const words of lines.values()){
    let cell;
    for(const t of words){
      const prev=cell?.words.at(-1);
      const gap=prev?t.x-prev.r:Infinity;
      const height=prev?Math.max(prev.d-prev.y,t.d-t.y):0;
      if(!prev || gap>Math.max(3,0.65*height)){
        cell={words:[],text:"",x:t.x,y:t.y,d:t.d};
        cells.push(cell);
      }else if(!/[@._+%\/-]$/.test(prev.text) && !/^[@._+%\/-]/.test(t.text)){
        cell.text+=" ";
      }
      t.start=cell.text.length;
      cell.text+=t.text;
      t.end=cell.text.length;
      cell.words.push(t);
      cell.r=t.r;
      cell.y=Math.min(cell.y,t.y);
      cell.d=Math.max(cell.d,t.d);
    }
  }

  // A sparse OCR pass can put a form label and its value in separate blocks.
  // Match only the nearest field on the same baseline. Never span the gutter.
  cells.sort((a,b)=>a.x-b.x);
  for(const [index,cell] of cells.entries()){
    const s=cell.text;
    const mark=(start,end)=>{
      const hit=cell.words.filter(t=>t.end>start && t.start<end);
      if(!hit.length)return;
      const x=Math.max(0,Math.min(...hit.map(t=>t.x))-6);
      const y=Math.max(0,Math.min(...hit.map(t=>t.y))-5);
      const r=Math.min(w,Math.max(...hit.map(t=>t.r))+6);
      const d=Math.min(h,Math.max(...hit.map(t=>t.d))+5);
      if(!masks.some(m=>x>=m.x && y>=m.y && r<=m.x+m.w && d<=m.y+m.h))
        masks.push({kind:"mask",x,y,w:r-x,h:d-y});
    };
    const field=fieldLabel(s);
    if(field){
      if(field.value)markField(field.kind,field.value,(n)=>mark(s.length-field.value.length,s.length-field.value.length+n));
      else{
        const height=cell.d-cell.y;
        for(let i=index+1;i<cells.length;i++){
          const other=cells[i];
          if(other.x-cell.r>Math.min(360,16*height))break;
          if(other.x<cell.r || Math.abs(other.d-cell.d)>height*0.42)continue;
          if(!other.label)other.label=field.kind;
          break;
        }
      }
    }else if(cell.label)markField(cell.label,s,n=>mark(0,n));

    const pattern=/[\w.+%-]+@[\w.-]+\.[a-z]{2,}|\bORD-?\d{4,14}\b|(?:sk[-_]|gh[pousr]_|github_pat_|AKIA|xox[baprs]-|token[_-]|sk_(?:live|test)_|glpat-)[\w-]{8,}|eyJ[\w-]+\.[\w-]+\.[\w-]+|\b(?:bearer +|(?:token|api[_ -]?key) *[:=] *)[\w./+=-]{6,}/gi;
    for(const match of s.matchAll(pattern))mark(match.index,match.index+match[0].length);
    // Keep an invalid 16-digit card from matching a shorter phone suffix.
    for(const m of s.matchAll(/(?<![\w])\+?\d(?:[ ().-]*\d){8,}(?!\w)/g)){
      const digits=m[0].replace(/\D/g,"");
      const phone=digits.length<=12 || (m[0][0]==="+" && digits.length<=15);
      if(phone || validCard(digits))mark(m.index,m.index+m[0].length);
    }
    for(const m of s.matchAll(/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]){11,30}\b/gi)){
      // A following action such as "Copy" can look like another IBAN group.
      for(let candidate=m[0];candidate.length>=15;){
        const iban=candidate.replaceAll(" ","").toUpperCase();
        if(iban.length<15)break;
        let remainder=0;
        for(const c of iban.slice(4)+iban.slice(0,4)){
          remainder=(remainder*(c>"9"?100:10)+parseInt(c,36))%97;
        }
        if(remainder===1){
          mark(m.index,m.index+candidate.length);
          break;
        }
        if(candidate.lastIndexOf(" ")<0)break;
        candidate=candidate.slice(0,candidate.lastIndexOf(" "));
      }
    }
  }
  return {masks,edges};
}

function validCard(digits){
  if(digits.length<13 || digits.length>19 || /^(\d)\1+$/.test(digits))return false;
  let sum=0;
  for(let i=0;i<digits.length;i++){
    let n=Number(digits[digits.length-1-i]);
    if(i%2)n*=2;
    sum+=n>9?n-9:n;
  }
  return sum%10===0;
}

const labelPatterns=[
  ["person",/^(?:full name|customer(?: name)?|client(?: name)?|name|фио|ф\.и\.о\.?|клиент|получатель|имя и фамилия|nombre(?: completo)?|cliente|nome(?: completo)?|vollständiger name|kunde|kundenname)$/iu],
  ["address",/^(?:(?:shipping |billing |street )?address|адрес(?: доставки| проживания)?|dirección(?: de envío)?|endereço(?: de entrega)?|adresse|lieferadresse|anschrift)$/iu],
  ["order",/^(?:order(?: number| id)?|заказ|номер заказа|pedido|número de pedido|bestellnummer|bestellung)$/iu],
  ["account",/^(?:bank account|account number|номер сч[её]та|расч[её]тный сч[её]т|сч[её]т|cuenta bancaria|conta bancária|kontonummer)$/iu]
];
function fieldLabel(text){
  const m=text.match(/^([^:=#№]{1,35}?)(?: *[:=#№] *(.+)?|$)/u);
  if(!m)return;
  const entry=labelPatterns.find(([,pattern])=>pattern.test(m[1].trim()));
  if(entry)return {kind:entry[0],value:m[2]};
}
function markField(kind,value,mark){
  if(kind==="person"){
    if(/^\p{Lu}[\p{L}'’-]+(?: +(?:de|da|do|dos|von|van|\p{Lu}[\p{L}'’-]+)){1,4}$/u.test(value))mark(value.length);
  }else if(kind==="address"){
    if(/\p{L}{2}/u.test(value) && /\d/.test(value) && /[ ,]/.test(value))mark(value.length);
  }else if(kind==="order"){
    const id=value.match(/^#?\d{4,18}\b/);
    if(id)mark(id[0].length);
  }else if(kind==="account"){
    if(/^\d[ \d-]*$/.test(value) && /^[0-9]{6,24}$/.test(value.replace(/\D/g,"")))mark(value.length);
  }
}
if(typeof document==='undefined'){
  importScripts('vendor/zip.js','vendor/core.js','vendor/eng.js','vendor/rus.js');
  self.onmessage=async e=>{
    try{self.postMessage(await recognize(e.data));}
    catch{self.postMessage(null);}
  };
}
