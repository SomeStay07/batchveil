"use strict";

Object.assign(phrases, {
  "Next size · {size} · {n}":["Следующий размер · {size} · {n}","Siguiente tamaño · {size} · {n}","Próximo tamanho · {size} · {n}","Nächste Größe · {size} · {n}"],
  "After ZIP download, open the next size with a fresh layout.":["Скачайте ZIP, чтобы перейти к следующему размеру. Маски придётся поставить заново.","Tras descargar el ZIP, abre el tamaño siguiente sin marcas.","Após baixar o ZIP, abra o próximo tamanho sem marcas.","Nach dem ZIP-Download die nächste Größe ohne Markierungen öffnen."],
  "Checking image sizes…":["Проверяем размеры снимков…","Comprobando tamaños…","Verificando tamanhos…","Bildgrößen werden geprüft…"],
  "Choose one image size": [
    "Выберите размер снимков", "Elige un tamaño de imagen",
    "Escolha um tamanho de imagem", "Bildgröße auswählen"
  ],
  "No matching images": [
    "Нет снимков нужного размера", "Ninguna imagen coincide",
    "Nenhuma imagem corresponde", "Keine passenden Bilder"
  ],
  "Choose the first size. Each group has its own layout and ZIP.": [
    "Выберите, с каких снимков начать. Для каждого размера вы получите отдельный ZIP.",
    "Elige el primer tamaño. Cada grupo tiene su propia plantilla y ZIP.",
    "Escolha o primeiro tamanho. Cada grupo tem seu próprio modelo e ZIP.",
    "Erste Größe wählen. Jede Gruppe erhält eine eigene Vorlage und ZIP-Datei."
  ],
  "This layout fits {size} only. Open other sizes separately.": [
    "Разметка подходит только для снимков {size}. Остальные размеры откройте отдельно.",
    "Esta plantilla solo sirve para {size}. Abre los demás tamaños por separado.",
    "Este modelo só serve para {size}. Abra os outros tamanhos separadamente.",
    "Diese Vorlage passt nur für {size}. Öffne andere Größen separat."
  ],
  "Files · {n}": ["Файлов · {n}", "Archivos · {n}", "Arquivos · {n}", "Dateien · {n}"],
  "Cannot open": ["Не удалось открыть", "No se puede abrir", "Não foi possível abrir", "Öffnen nicht möglich"],
  "Cancel": ["Отмена", "Cancelar", "Cancelar", "Abbrechen"]
});

// Group in selection order, using the same decoded orientation as the editor.
// Keep at most one extra bitmap alive and never rescale the template or a file.
async function chooseGroup(files, reference = null, remaining = []) {
  if (!files.length || (files.length === 1 && !reference)) return files;
  const keyOf = image => image.width + "x" + image.height;
  const sizeLabel = key => key.replace("x", " × ") + " px";
  const required = reference ? keyOf(reference) : null;
  const groups = new Map();
  const rejected = [];
  for (const file of files) {
    let image;
    try {
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 30000000) {
        rejected.push(file);
        continue;
      }
      image = await createImageBitmap(file);
      if (typeof limits === "function") limits(image.width, image.height);
      const key = keyOf(image);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(file);
    } catch {
      rejected.push(file);
    } finally {
      image?.close();
    }
  }

  // Preserve the editor's existing unreadable-file recovery for ordinary sets.
  if (!groups.size || (groups.size === 1 && (required ? groups.has(required) : !rejected.includes(files[0])))) return files;

  const element = (tag, text) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const dialog = element("dialog");
  dialog.id = "groupPicker";
  dialog.setAttribute("aria-labelledby", "groupTitle");
  dialog.setAttribute("aria-describedby", "groupHint");
  const noMatch = required && !groups.has(required);
  const title = element("h2", translate(noMatch ? "No matching images" : "Choose one image size"));
  title.id = "groupTitle";
  const hint = element("p", required
    ? translate("This layout fits {size} only. Open other sizes separately.", {size:sizeLabel(required)})
    : translate("Choose the first size. Each group has its own layout and ZIP."));
  hint.id = "groupHint";
  const list = element("div");
  list.className = "size-options";
  const cancel = element("button", translate("Cancel"));
  cancel.id = "cancelGroup";
  cancel.type = "button";
  dialog.append(title, hint, list, cancel);
  // Keyboard shortcuts and drops must not edit the document behind the modal.
  dialog.onkeydown = event => event.stopPropagation();
  dialog.onpaste = event => event.stopPropagation();
  dialog.ondrop = event => {
    event.preventDefault();
    event.stopPropagation();
  };

  let selection = null;
  const addGroup = (key, members) => {
    const button = element("button");
    button.type = "button";
    if (key) button.dataset.size = key;
    button.disabled = !key || (!!required && key !== required);
    const heading = element("span");
    heading.append(
      element("strong", key ? sizeLabel(key) : translate("Cannot open")),
      element("span", translate("Files · {n}", {n:members.length}))
    );
    const names = element("span");
    names.className = "group-files";
    for (const file of members) names.append(element("bdi", file.name));
    button.append(heading, names);
    if (!button.disabled) button.onclick = () => {
      selection = members;
      dialog.close();
    };
    list.append(button);
  };
  if (required && !noMatch) addGroup(required, groups.get(required));
  for (const [key, members] of groups) if (key !== required) addGroup(key, members);
  if (rejected.length) addGroup(null, rejected);
  if (noMatch) list.tabIndex = 0;
  cancel.onclick = () => dialog.close();
  document.body.append(dialog);
  try {
    const closed = new Promise(resolve => dialog.addEventListener("close", resolve, {once:true}));
    dialog.showModal();
    await closed;
    if(selection && !required){
      for(const [size,items] of groups)if(items!==selection)remaining.push({size,items});
    }
    return selection;
  } finally {
    dialog.remove();
  }
}

// Keep only file references in the current tab. Never reuse coordinates across sizes.
function sizeQueue(){
  let button=byId("nextSize");
  if(!button){
    button=document.createElement("button");
    button.id="nextSize";
    byId("gallery").after(button);
    button.onclick=fileAction(async()=>{
      if(!batch?.saved || !batch.remaining?.length)return;
      const old=batch;
      const [next,...rest]=old.remaining;
      batch=null;
      try{
        await loadImage(next.items[0],next.items[0].name,false);
      }catch(error){
        batch=old;
        throw error;
      }
      await startSet(next.items,true);
      assignSizes(rest,next.size);
    });
  }
  const next=batch?.remaining?.[0];
  button.hidden=!next;
  if(!next)return;
  button.disabled=loading || !batch.saved;
  button.textContent=batch.saved
    ? translate("Next size · {size} · {n}",{size:next.size,n:next.items.length})
    : translate("After ZIP download, open the next size with a fresh layout.");
}

function assignSizes(remaining,size){
  batch.remaining=remaining;
  byId("prefix").value="batchveil-"+size;
  update();
}
