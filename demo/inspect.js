"use strict";

Object.assign(phrases, {
  "Inspect mask edges": ["Проверить края крупно","Ampliar los bordes","Ampliar bordas","Ränder vergrößern"],
  "Mask {id} · {n} of {total}": ["Маска {id} · {n} из {total}","Máscara {id} · {n} de {total}","Máscara {id} · {n} de {total}","Maske {id} · {n} von {total}"],
  "Check the area around the mask for visible details.": [
    "Проверьте, не видны ли данные по краям маски.",
    "Comprueba si se ven datos junto a la máscara.",
    "Verifique se há dados visíveis nas bordas da máscara.",
    "Prüfe, ob am Maskenrand Daten sichtbar sind."
  ],
  "Next mask": ["Следующая маска","Siguiente máscara","Próxima máscara","Nächste Maske"],
  "Edit mask": ["Исправить","Corregir","Corrigir","Bearbeiten"],
  "Close view": ["Закрыть","Cerrar","Fechar","Schließen"]
});

// Inspect only the flattened preview, never the source bitmap or the editing surface.
const renderInspection = (() => {
  let panel, dialog, launch, title, note, stage, lens, next, edit, close;
  let regions = [], index = 0;
  function element(tag, parent, id) {
    const node = document.createElement(tag);
    node.id = id;
    parent.append(node);
    return node;
  }
  function clearLens() {
    lens.width = lens.height = 0;
  }
  function mount() {
    panel = document.createElement("div");
    panel.id = "inspection";
    byId("signals").after(panel);
    launch = element("button", panel, "inspectEdges");
    dialog = element("dialog", panel, "edgeDialog");
    dialog.setAttribute("aria-labelledby","edgeTitle");
    dialog.setAttribute("aria-describedby","edgeNote");
    title = element("h2", dialog, "edgeTitle");
    title.setAttribute("aria-live","polite");
    note = element("p", dialog, "edgeNote");
    stage = element("div", dialog, "edgeStage");
    stage.tabIndex = 0;
    lens = element("canvas", stage, "edgeLens");
    const controls = element("div", dialog, "edgeControls");
    edit = element("button", controls, "edgeEdit");
    next = element("button", controls, "edgeNext");
    close = element("button", controls, "edgeClose");
    close.className = "primary";
    close.autofocus = true;
    launch.setAttribute("aria-haspopup","dialog");
    launch.onclick = () => {
      if (!preview) byId("preview").click();
      if (!preview || panel.hidden || !regions.length) return;
      index = 0;
      dialog.showModal();
      show();
    };
    next.onclick = () => {
      index = (index + 1) % regions.length;
      show();
    };
    close.onclick = () => dialog.close();
    dialog.onclose = () => { if (!dialog.open) clearLens(); };
    edit.onclick = () => {
      dialog.close();
      if (preview) byId("preview").click();
      const adjust = byId("layers").children[regions[index]?.id - 1]?.querySelector("button");
      if (adjust && !adjust.disabled) adjust.click();
    };
  }
  function show() {
    const {id,x,y,w,h} = regions[index];
    const label = translate("Mask {id} · {n} of {total}", {id,n:index+1,total:regions.length});
    title.textContent = label;
    lens.setAttribute("aria-label",label);
    lens.width = w;
    lens.height = h;
    lens.style.width = (2*w) + "px";
    lens.style.backgroundColor = screenCanvas.style.backgroundColor;
    lens.getContext("2d").drawImage(screenCanvas,x,y,w,h,0,0,w,h);
    stage.scrollTo(0,0);
  }
  return function renderInspection(ids) {
    if (!panel) mount();
    panel.hidden = true;
    regions = [];
    if (!current || !ids?.length || loading || comparing || drag || differences || byId("signals").hidden) {
      if (dialog.open) dialog.close();
      clearLens();
      return;
    }
    const crop = frame();
    if (preview && (screenCanvas.width !== crop.w || screenCanvas.height !== crop.h)) return;
    for (const id of ids) {
      const m = layout.layers[id - 1];
      if (m?.kind !== "mask") continue;
      const left = m.x-crop.x, top = m.y-crop.y;
      if (left >= crop.w || top >= crop.h || left + m.w <= 0 || top + m.h <= 0) continue;
      const margin=edgeMargin(m.h);
      const x = Math.max(0,left-margin), y = Math.max(0,top-margin);
      const w = Math.min(crop.w,left+m.w+margin)-x;
      const h = Math.min(crop.h,top+m.h+margin)-y;
      regions.push({id,x,y,w,h});
    }
    if (!regions.length || (dialog.open && !preview)) {
      if (dialog.open) dialog.close();
      clearLens();
      return;
    }
    panel.hidden = false;
    launch.textContent = translate("Inspect mask edges");
    note.textContent = translate("Check the area around the mask for visible details.");
    edit.textContent = translate("Edit mask");
    next.textContent = translate("Next mask");
    next.hidden = regions.length < 2;
    close.textContent = translate("Close view");
    if (dialog.open) {
      index = Math.min(index,regions.length-1);
      show();
    }
  };
})();
