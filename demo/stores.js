"use strict";
(function(){
  const CWS="https://chromewebstore.google.com/detail/pkjjdipcpakidchonpcckoohadbokhoi?utm_source=batchveil_demo&utm_medium=webapp&utm_campaign=post_export";
  const AMO="https://addons.mozilla.org/en-US/firefox/addon/batchveil/?utm_source=batchveil_demo&utm_medium=webapp&utm_campaign=post_export";
  const COPY={
    en:{lead:"Want 1-click tab capture and offline local use? Install the free extension:",chrome:"Add to Chrome",firefox:"Add to Firefox",home:"About BatchVeil",path:"../"},
    ru:{lead:"Нужен захват вкладки в 1 клик и работа офлайн? Бесплатное расширение:",chrome:"Установить в Chrome",firefox:"Установить в Firefox",home:"О BatchVeil",path:"../ru/"},
    es:{lead:"¿Quieres capturar pestañas en 1 clic y usarlo sin conexión? Extensión gratuita:",chrome:"Agregar a Chrome",firefox:"Agregar a Firefox",home:"Acerca de BatchVeil",path:"../es/"},
    pt_BR:{lead:"Quer capturar abas em 1 clique e usar offline? Extensão gratuita:",chrome:"Adicionar ao Chrome",firefox:"Adicionar ao Firefox",home:"Sobre o BatchVeil",path:"../pt-br/"},
    de:{lead:"Tabs mit 1 Klick erfassen und offline nutzen? Kostenlose Erweiterung:",chrome:"Zu Chrome hinzufügen",firefox:"Zu Firefox hinzufügen",home:"Über BatchVeil",path:"../de/"}
  };
  function activeLang(){
    const sel=document.getElementById("language");
    const v=(sel&&sel.value)||new URLSearchParams(location.search).get("lang")||"en";
    return COPY[v]?v:"en";
  }
  function link(href,text,cls){
    const a=document.createElement("a");
    a.href=href;a.textContent=text;
    if(href.startsWith("https://")){a.target="_blank";a.rel="noopener";}
    if(cls)a.className=cls;
    return a;
  }
  function mount(){
    const aside=document.querySelector("aside");
    const footer=document.querySelector("footer");
    if(!aside||!footer)return;
    const box=document.createElement("div");
    box.id="demoStores";box.className="demo-stores";
    aside.append(box);
    const nav=document.createElement("nav");
    nav.id="demoFooterNav";nav.className="demo-footer-nav";
    footer.insertAdjacentElement("afterend",nav);
    function render(){
      const c=COPY[activeLang()];
      box.replaceChildren();
      const p=document.createElement("p");p.textContent=c.lead;
      const row=document.createElement("div");row.className="demo-links";
      row.append(link(CWS,c.chrome,"primary"),link(AMO,c.firefox,""));
      box.append(p,row);
      nav.replaceChildren(link(c.path,c.home,""),document.createTextNode(" · "),link(CWS,c.chrome,""),document.createTextNode(" · "),link(AMO,c.firefox,""));
    }
    render();
    const sel=document.getElementById("language");
    if(sel)sel.addEventListener("change",render);
    for(const id of ["archive","export","copy"]){
      const btn=document.getElementById(id);
      if(btn)btn.addEventListener("click",()=>box.classList.add("ready"));
    }
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);else mount();
})();
