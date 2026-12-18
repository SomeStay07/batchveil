"use strict";
let language = "en";
const phrases = {
  "Examples": ["Примеры", "Ejemplos", "Exemplos", "Beispiele"],
  "One image": ["Один снимок", "Una imagen", "Uma imagem", "Ein Bild"],
  "Two images": ["Два снимка", "Dos imágenes", "Duas imagens", "Zwei Bilder"],
  "Reduce scaling noise · small changes may be hidden": ["Сгладить различия масштаба. Мелкие изменения могут исчезнуть.", "Reducir el ruido de escala. Puede ocultar cambios pequeños.", "Reduzir o ruído de escala. Pequenas mudanças podem passar despercebidas.", "Skalierungsrauschen verringern. Kleine Änderungen können dabei verschwinden."],
  "Transparent image · Check on dark background": ["Проверить прозрачные участки на тёмном фоне", "Revisar transparencias sobre fondo oscuro", "Conferir áreas transparentes em fundo escuro", "Transparente Bereiche auf dunklem Hintergrund prüfen"],
  "Download reviewed images only?":["Скачать только проверенные снимки?","¿Descargar solo imágenes revisadas?","Baixar apenas imagens revisadas?","Nur geprüfte Bilder herunterladen?"],
  "Try two images":["Пример из двух снимков","Probar dos imágenes","Testar duas imagens","Zwei Bilder testen"],
  "Adjust": ["Настроить","Ajustar","Ajustar","Anpassen"],
  "Width": ["Ширина","Ancho","Largura","Breite"],
  "Height": ["Высота","Altura","Altura","Höhe"],
  "Example": [
    "Пример",
    "Ejemplo",
    "Exemplo",
    "Beispiel"
  ],
  "Open image": [
    "Открыть файл",
    "Abrir imagen",
    "Abrir imagem",
    "Bild öffnen"
  ],
  "Replace image": [
    "Заменить снимок",
    "Reemplazar imagen",
    "Substituir imagem",
    "Bild ersetzen"
  ],
  "Review a set": [
    "Проверить серию",
    "Revisar lote",
    "Revisar lote",
    "Serie prüfen"
  ],
  "Mask": [
    "Маска",
    "Ocultar",
    "Ocultar",
    "Abdecken"
  ],
  "Number": [
    "Номер",
    "Número",
    "Número",
    "Nummer"
  ],
  "Crop": [
    "Обрезка",
    "Recortar",
    "Recortar",
    "Zuschneiden"
  ],
  "Undo": [
    "Отменить",
    "Deshacer",
    "Desfazer",
    "Zurück"
  ],
  "Redo": [
    "Повторить",
    "Rehacer",
    "Refazer",
    "Wiederholen"
  ],
  "Full frame": [
    "Весь кадр",
    "Imagen completa",
    "Imagem inteira",
    "Ganzes Bild"
  ],
  "Choose a screenshot": [
    "Выберите скриншот",
    "Elige una captura",
    "Escolha uma captura",
    "Screenshot auswählen"
  ],
  "Open a PNG, JPEG or WebP, or try the example.": ["Откройте PNG, JPEG или WebP либо выберите пример.", "Abre un archivo PNG, JPEG o WebP o elige un ejemplo.", "Abra um arquivo PNG, JPEG ou WebP ou escolha um exemplo.", "Öffne eine PNG-, JPEG- oder WebP-Datei oder wähle ein Beispiel."],
  "Previous": [
    "Было",
    "Anterior",
    "Anterior",
    "Vorher"
  ],
  "Current": [
    "Стало",
    "Actual",
    "Atual",
    "Nachher"
  ],
  "Highlight changes": [
    "Показать изменения",
    "Resaltar cambios",
    "Destacar alterações",
    "Änderungen zeigen"
  ],
  "Save your work before leaving this set.": ["Скачайте файлы, прежде чем закрыть серию.", "Descarga el resultado antes de cerrar el lote.", "Baixe o resultado antes de fechar o lote.", "Bilder vor dem Schließen der Serie speichern."],
  "Leave set": [
    "Закрыть серию",
    "Cerrar lote",
    "Fechar lote",
    "Serie schließen"
  ],
  "Export": [
    "Экспорт",
    "Exportar",
    "Exportar",
    "Export"
  ],
  "PNG filename": [
    "Имя файла PNG",
    "Nombre del PNG",
    "Nome do PNG",
    "PNG-Dateiname"
  ],
  "Preview final crop": [
    "Проверить результат",
    "Ver resultado",
    "Conferir resultado",
    "Vorschau öffnen"
  ],
  "I checked the image and all masks.": ["Снимок проверен. Личные данные скрыты.", "He revisado la imagen y las máscaras.", "Conferi a imagem e as máscaras.", "Bild und Masken geprüft."],
  "Download PNG": [
    "Скачать PNG",
    "Descargar PNG",
    "Baixar PNG",
    "PNG speichern"
  ],
  "Copy PNG": [
    "Копировать",
    "Copiar PNG",
    "Copiar PNG",
    "PNG kopieren"
  ],
  "Check for visible personal details. The PNG contains only the final image.": ["В готовом PNG маску нельзя снять. Исходный снимок останется у вас.", "Comprueba que no se vean datos privados. El PNG solo incluye la imagen final.", "Confira se os dados pessoais estão ocultos. O PNG contém apenas a imagem final.", "Prüfe, ob alle persönlichen Daten verdeckt sind. Die PNG-Datei enthält nur das fertige Bild."],
  "Layout": [
    "Разметка",
    "Plantilla",
    "Modelo",
    "Vorlage"
  ],
  "Import JSON": ["Импорт JSON", "Importar JSON", "Importar JSON", "JSON laden"],
  "Export JSON": ["Экспорт JSON", "Exportar JSON", "Exportar JSON", "JSON exportieren"],
  "The JSON file saves the filename, dimensions and positions without the image.": ["В JSON сохраняются имя файла, размеры и координаты. Самого снимка в нём нет.", "El JSON guarda el nombre del archivo, las dimensiones y las posiciones. No incluye la imagen.", "O JSON guarda o nome do arquivo, as dimensões e as posições. A imagem fica de fora.", "Die JSON-Datei enthält Dateinamen, Maße und Positionen. Das Bild bleibt separat."],
  "Quick layouts": [
    "Быстрые шаблоны",
    "Plantillas rápidas",
    "Modelos rápidos",
    "Schnellvorlagen"
  ],
  "Paste an image": [
    "Вставить снимок",
    "Pegar imagen",
    "Colar imagem",
    "Bild einfügen"
  ],
  "Drop a file to start a new image. Replace image keeps your layout.": [
    "Перетащите файл для нового снимка. Чтобы сохранить разметку, нажмите «Заменить снимок».",
    "Arrastra un archivo para empezar de cero. Reemplazar imagen conserva la plantilla.",
    "Arraste para começar de novo. Substituir imagem mantém o modelo.",
    "Datei hier ablegen für ein neues Bild. Bild ersetzen behält die Vorlage."
  ],
  "Local processing · Closing this tab discards unsaved work.": ["Снимки остаются на устройстве. Сохраните правки перед закрытием вкладки.", "Las imágenes se quedan en tu dispositivo. Guarda los cambios antes de cerrar la pestaña.", "As imagens ficam neste dispositivo. Salve as alterações antes de fechar a aba.", "Die Bilder bleiben auf diesem Gerät. Speichere deine Änderungen, bevor du den Tab schließt."],
  "Language": [
    "Язык",
    "Idioma",
    "Idioma",
    "Sprache"
  ],
  "Editing tools": [
    "Инструменты",
    "Herramientas",
    "Ferramentas",
    "Werkzeuge"
  ],
  "Screenshot editor": [
    "Редактор скриншотов",
    "Editor de capturas",
    "Editor de capturas",
    "Screenshot-Editor"
  ],
  "Annotations": [
    "Пометки",
    "Anotaciones",
    "Anotações",
    "Markierungen"
  ],
  "Draw a mask. Drag its center to move or its edges to resize.": ["Выделите текст, который хотите скрыть. Маску можно перетащить или растянуть за край.", "Arrastra para crear una máscara. Muévela desde el centro o ajusta los bordes.", "Arraste para criar uma máscara. Mova pelo centro ou ajuste o tamanho pelas bordas.", "Ziehe eine Maske auf. Ziehe sie in der Mitte zum Verschieben oder am Rand zum Vergrößern und Verkleinern."],
  "Click to place the next numbered marker.": [
    "Нажмите на снимок, чтобы поставить номер.",
    "Haz clic para colocar el siguiente número.",
    "Clique para inserir o próximo número.",
    "Klicke für die nächste Nummer."
  ],
  "Drag to select the area to export.": [
    "Выделите часть снимка, которую хотите сохранить.",
    "Arrastra para elegir el área que quieres exportar.",
    "Arraste para escolher a área de exportação.",
    "Ziehe den gewünschten Bildausschnitt auf."
  ],
  "Exported {n} of {total}": [
    "Экспортировано {n} из {total}",
    "Exportadas {n} de {total}",
    "Exportadas {n} de {total}",
    "Exportiert {n} von {total}"
  ],
  "Previous image with the current layout": [
    "Прежний снимок с текущей разметкой",
    "Imagen anterior con la plantilla actual",
    "Imagem anterior com o modelo atual",
    "Vorheriges Bild mit aktueller Vorlage"
  ],
  "Final PNG preview": [
    "Так выглядит итоговый PNG",
    "Vista previa del PNG",
    "Prévia do PNG",
    "PNG-Vorschau"
  ],
  "Compare the two releases with this layout.": ["На обоих снимках одинаковые маски и обрезка.", "Ambas imágenes usan las mismas máscaras y el mismo recorte.", "As duas imagens usam as mesmas máscaras e o mesmo recorte.", "Für beide Bilder gelten dieselben Abdeckungen und derselbe Ausschnitt."],
  "Replace with a same-size image to compare releases.": [
    "Для сравнения замените снимок на другой такого же размера.",
    "Reemplaza la imagen por otra del mismo tamaño para comparar.",
    "Substitua por outra imagem do mesmo tamanho para comparar.",
    "Ersetze das Bild durch ein gleich großes zum Vergleichen."
  ],
  "{n} changed areas in the crop. Check mask positions manually.": ["Изменённых участков в кадре: {n}. Проверьте края масок.", "Zonas con cambios en el recorte: {n}. Revisa los bordes de las máscaras.", "Áreas alteradas no recorte: {n}. Confira as bordas das máscaras.", "Geänderte Bereiche im Ausschnitt: {n}. Prüfe die Ränder der Abdeckungen."],
  "Remove": [
    "Убрать",
    "Quitar",
    "Remover",
    "Entfernen"
  ],
  "Back to editing": [
    "Вернуться к правкам",
    "Volver a editar",
    "Voltar à edição",
    "Weiter bearbeiten"
  ],
  "Fit": [
    "Вписать",
    "Ajustar",
    "Ajustar",
    "Einpassen"
  ],
  "Review the current image before export.": [
    "Перед экспортом проверьте снимок.",
    "Revisa la imagen antes de exportar.",
    "Confira a imagem antes de exportar.",
    "Prüfe das Bild vor dem Export."
  ],
  "Limit of 100 annotations reached.": ["Уже 100 пометок. Удалите одну, чтобы добавить новую.", "Ya hay 100 anotaciones. Quita una para añadir otra.", "Já há 100 anotações. Remova uma para adicionar outra.", "Das Bild hat 100 Markierungen. Entferne eine, um eine neue hinzuzufügen."],
  "Select a valid BatchVeil layout.": [
    "Выберите разметку BatchVeil.",
    "Elige una plantilla de BatchVeil.",
    "Escolha um modelo do BatchVeil.",
    "Wähle eine BatchVeil-Vorlage."
  ],
  "Layout dimensions differ. Use the original window size and zoom.": ["Для этой разметки нужен снимок той же ширины и высоты, что и исходный.", "Usa una captura del mismo tamaño en píxeles que la original.", "Use uma captura com as mesmas dimensões em pixels da original.", "Diese Vorlage passt nur auf Bilder mit denselben Pixelmaßen wie das Original."],
  "Invalid layout file.": ["Не удалось прочитать разметку. Выберите JSON из BatchVeil.", "No se pudo leer la plantilla. Elige un JSON exportado desde BatchVeil.", "Não foi possível ler o modelo. Escolha um JSON exportado pelo BatchVeil.", "Die Vorlage lässt sich nicht lesen. Wähle eine JSON-Datei aus BatchVeil."],
  "Annotation outside the image.": [
    "Пометка за пределами кадра.",
    "Anotación fuera de la imagen.",
    "Anotação fora da imagem.",
    "Markierung außerhalb des Bildes."
  ],
  "Invalid mask or crop.": ["Маска и область обрезки должны помещаться в кадр.", "La máscara y el recorte deben quedar dentro de la imagen.", "A máscara e o recorte precisam ficar dentro da imagem.", "Abdeckung und Ausschnitt müssen innerhalb des Bildes liegen."],
  "Unknown annotation type.": [
    "Неизвестный тип пометки.",
    "Tipo de anotación desconocido.",
    "Tipo de anotação desconhecido.",
    "Unbekannte Markierung."
  ],
  "Use an image up to 20 megapixels, at most 10,000 pixels per side.": ["Выберите снимок до 20 Мп. Длина каждой стороны до 10 000 пикселей.", "Elige una imagen de hasta 20 MP y 10 000 píxeles por lado.", "Escolha uma imagem de até 20 MP e 10.000 pixels por lado.", "Wähle ein Bild mit höchstens 20 MP und maximal 10.000 Pixeln pro Seite."],
  "Use a PNG, JPEG or WebP under 30 MB.": [
    "Нужен PNG, JPEG или WebP до 30 МБ.",
    "Usa PNG, JPEG o WebP de hasta 30 MB.",
    "Use PNG, JPEG ou WebP de até 30 MB.",
    "PNG, JPEG oder WebP bis 30 MB verwenden."
  ],
  "Image could not be decoded.": ["Не удалось открыть снимок. Попробуйте другой файл.", "No se pudo abrir la imagen. Prueba con otro archivo.", "Não foi possível abrir a imagem. Tente outro arquivo.", "Das Bild lässt sich nicht öffnen. Versuche es mit einer anderen Datei."],
  "Size mismatch. Match the first image’s size and zoom, or use Open image to start over.": ["Размеры не совпадают. Выберите снимок того же размера или начните заново через «Открыть снимки».", "El tamaño no coincide. Elige una captura del mismo tamaño o empieza de nuevo con «Abrir capturas».", "O tamanho é diferente. Escolha uma imagem do mesmo tamanho ou recomece em “Abrir capturas”.", "Die Bildgröße stimmt nicht überein. Wähle ein gleich großes Bild oder starte mit „Bilder öffnen“ neu."],
  "Layout reapplied. Check every mask for shifted content.": ["Проверьте, остались ли личные данные под масками.", "Plantilla aplicada. Comprueba que las máscaras aún cubran los datos.", "Modelo aplicado. Confira se as máscaras ainda cobrem os dados.", "Vorlage angewendet. Prüfe, ob die Abdeckungen noch passen."],
  "Drag over any details you need to hide.": [
    "Выделите данные, которые нужно скрыть.",
    "Arrastra sobre los datos que quieras ocultar.",
    "Arraste sobre os dados que quiser ocultar.",
    "Überdecke private Angaben durch Ziehen."
  ],
  "Layout file is too large.": ["Выберите файл разметки до 64 КБ.", "Elige una plantilla de hasta 64 kB.", "Escolha um modelo de até 64 KB.", "Wähle eine Vorlage mit höchstens 64 KB."],
  "PNG export failed.": [
    "Не удалось создать PNG.",
    "Error al crear el PNG.",
    "Falha ao criar o PNG.",
    "PNG-Export fehlgeschlagen."
  ],
  "Download requested for {name}": ["Проверьте файл {name} в загрузках.", "Busca {name} en tus descargas.", "Procure {name} nos downloads.", "Suche in den Downloads nach {name}."],
  "PNG copied.": [
    "PNG скопирован.",
    "PNG copiado.",
    "PNG copiado.",
    "PNG kopiert."
  ],
  "Copying PNG…": ["Копируем PNG…","Copiando PNG…","Copiando PNG…","PNG wird kopiert…"],
  "Copy failed. The original image may still be on the clipboard. Download the PNG instead.": [
    "Не удалось скопировать. В буфере обмена мог остаться исходный снимок. Скачайте PNG.",
    "No se pudo copiar. El portapapeles podría contener la imagen original. Descarga el PNG.",
    "Falha ao copiar. A imagem original pode continuar na área de transferência. Baixe o PNG.",
    "Kopieren fehlgeschlagen. Die Zwischenablage kann noch das Original enthalten. Lade die PNG-Datei herunter."
  ],
  "Check all masks on {name} before exporting.": [
    "Проверьте маски в {name} перед экспортом.",
    "Revisa las máscaras de {name} antes de exportar.",
    "Confira as máscaras em {name} antes de exportar.",
    "Prüfe vor dem Export die Abdeckungen in {name}."
  ],
  "Choose up to 30 images per set.": [
    "Выберите до 30 снимков.",
    "Elige hasta 30 imágenes.",
    "Escolha até 30 imagens.",
    "Wähle bis zu 30 Bilder."
  ],
  "Duplicate output names. Include the language in each filename.": ["Имена после экспорта совпадут. Переименуйте файлы до загрузки.", "Hay nombres repetidos. Cambia los nombres antes de importar.", "Há nomes repetidos. Renomeie os arquivos antes de importar.", "Doppelte Dateinamen. Benenne die Dateien vor dem Import um."],
  "Set closed.": [
    "Серия закрыта.",
    "Lote cerrado.",
    "Lote fechado.",
    "Serie geschlossen."
  ],
  "Discard unsaved edits on other images?": [
    "Сбросить несохранённые изменения других снимков?",
    "¿Descartar cambios de otras imágenes?",
    "Descartar alterações das outras imagens?",
    "Ungespeicherte Änderungen anderer Bilder verwerfen?"
  ],
  "Discard unsaved edits?": [
    "Закрыть без сохранения правок?",
    "¿Descartar cambios sin guardar?",
    "Descartar alterações não salvas?",
    "Ungespeicherte Änderungen verwerfen?"
  ],
  "Local storage unavailable.": [
    "Не удалось открыть хранилище шаблонов.",
    "Almacenamiento local no disponible.",
    "Armazenamento local indisponível.",
    "Lokaler Speicher nicht verfügbar."
  ],
  "Empty": [
    "Пусто",
    "Vacía",
    "Vazio",
    "Leer"
  ],
  "Layout changed in another tab. Try again.": [
    "Шаблон изменён в другой вкладке. Попробуйте ещё раз.",
    "La plantilla cambió en otra pestaña. Reintenta.",
    "O modelo mudou em outra aba. Tente de novo.",
    "Vorlage in anderem Tab geändert. Erneut versuchen."
  ],
  "Apply": [
    "Применить",
    "Aplicar",
    "Aplicar",
    "Anwenden"
  ],
  "Overwrite": [
    "Заменить",
    "Reemplazar",
    "Substituir",
    "Ersetzen"
  ],
  "Remember": [
    "Запомнить",
    "Guardar aquí",
    "Guardar aqui",
    "Merken"
  ],
  "Delete": [
    "Удалить",
    "Eliminar",
    "Excluir",
    "Löschen"
  ],
  "Overwrite this layout?": [
    "Заменить шаблон?",
    "¿Reemplazar esta plantilla?",
    "Substituir este modelo?",
    "Vorlage ersetzen?"
  ],
  "Delete this layout?": [
    "Удалить шаблон?",
    "¿Eliminar esta plantilla?",
    "Excluir este modelo?",
    "Vorlage löschen?"
  ],
  "Layout saved on this device.": [
    "Шаблон сохранён на устройстве.",
    "Plantilla guardada en este dispositivo.",
    "Modelo salvo neste dispositivo.",
    "Vorlage lokal gespeichert."
  ],
  "Drop one file outside a set.": ["Закройте серию, прежде чем перетащить другой снимок.", "Cierra el lote antes de soltar otra imagen.", "Feche o lote antes de soltar outra imagem.", "Schließe die Serie, bevor du ein weiteres Bild ablegst."],
  "Example only. Compare Previous and Current, then preview the new image.": ["Нажмите «Было» и посмотрите, как изменилась роль Миры.", "Pulsa «Anterior» para ver qué rol tenía Mira.", "Clique em “Anterior” para ver qual era a função de Mira.", "Klicke auf „Vorher“, um Miras frühere Rolle zu sehen."],
  "Capture expired. Click the extension on the source tab again.": ["Снимок больше недоступен. Вернитесь на исходную вкладку и снова нажмите значок расширения.", "La captura caducó. Vuelve a la pestaña original y pulsa de nuevo la extensión.", "A captura expirou. Volte à aba original e clique de novo na extensão.", "Die Aufnahme ist abgelaufen. Wechsle zum ursprünglichen Tab und klicke erneut auf die Erweiterung."],
  "Visible tab captured. Load a layout or mark private details.": [
    "Снимок готов. Загрузите разметку или скройте личные данные.",
    "Captura lista. Carga una plantilla u oculta datos privados.",
    "Captura pronta. Carregue um modelo ou oculte dados privados.",
    "Aufnahme bereit. Lade eine Vorlage oder decke sensible Daten ab."
  ],
  "Open an ordinary web page and click the extension again, or import an image.": [
    "Откройте обычную веб-страницу и нажмите значок ещё раз или загрузите снимок.",
    "Abre una página web y pulsa de nuevo la extensión o importa una imagen.",
    "Abra uma página da web e clique de novo na extensão ou importe uma imagem.",
    "Öffne eine Webseite und klicke erneut auf die Erweiterung oder importiere ein Bild."
  ]
};

const englishOverrides = {
  "Reduce scaling noise · small changes may be hidden": "Reduce scaling noise. Small changes may be hidden.",
  "Transparent image · Check on dark background": "Check transparency on a dark background",
  "Open a PNG, JPEG or WebP, or try the example.": "Open a PNG, JPEG or WebP file, or try a sample.",
  "Check for visible personal details. The PNG contains only the final image.": "Check that all private details are covered. Only the final image goes into the PNG.",
  "The JSON file saves the filename, dimensions and positions without the image.": "The JSON file keeps the filename, size and positions. It contains no image.",
  "Local processing · Closing this tab discards unsaved work.": "Images stay on this device. Save your changes before closing the tab.",
  "Draw a mask. Drag its center to move or its edges to resize.": "Drag to draw a mask. Move it by the center or resize it by the edges.",
  "Compare the two releases with this layout.": "Both images use the same masks and crop.",
  "{n} changed areas in the crop. Check mask positions manually.": "{n} changed areas in the crop. Check the edges of each mask.",
  "Limit of 100 annotations reached.": "This image has 100 annotations. Remove one to add another.",
  "Layout dimensions differ. Use the original window size and zoom.": "This layout needs a screenshot with the same pixel dimensions as the original.",
  "Invalid layout file.": "Couldn’t read this layout. Choose a JSON file exported from BatchVeil.",
  "Invalid mask or crop.": "Invalid mask or crop. Keep the rectangle inside the image.",
  "Use an image up to 20 megapixels, at most 10,000 pixels per side.": "Choose an image up to 20 MP with no side longer than 10,000 pixels.",
  "Image could not be decoded.": "Couldn’t open this image. Try another file.",
  "Size mismatch. Match the first image’s size and zoom, or use Open image to start over.": "Size mismatch. Match the first image’s dimensions or start over with Open screenshots.",
  "Layout reapplied. Check every mask for shifted content.": "Layout applied. Check that the masks still cover the right details.",
  "Layout file is too large.": "Choose a layout file up to 64 KB.",
  "Download requested for {name}": "Check your downloads for {name}.",
  "Duplicate output names. Include the language in each filename.": "Duplicate filenames. Give each image a different name, then reopen the set.",
  "Drop one file outside a set.": "Close the current set before dropping another image.",
  "Example only. Compare Previous and Current, then preview the new image.": "Select Previous to see how Mira’s role changed.",
  "Capture expired. Click the extension on the source tab again.": "Capture expired. Go back to the original tab and click the extension again.",
  "Text recognition runs on this device and can miss details.": "Text recognition runs on this device. Check for anything it missed.",
  "ZIP too large. Use smaller sets.": "The PNGs exceed 150 MiB. Split the set into smaller groups.",
  "Added {n} masks. Check for misses.": "Added {n} masks. Check for anything still visible.",
  "Possible clipped text at {points}": "Text may be cut off near {points}.",
  "Scan failed. Check manually.": "Scan failed. Check the image manually.",
  "Download requested. Check your ZIP.": "Check your downloads for the ZIP file."
};

function translate(key, values={}) {
  const index = ["ru","es","pt_BR","de"].indexOf(language);
  const text = index < 0 && Object.hasOwn(englishOverrides,key) ? englishOverrides[key] : (phrases[key]?.[index] ?? key);
  return text.replace(/[{](\w+)[}]/g, (_, name) => values[name] ?? "");
}

Object.assign(phrases,{
  "Find and mask sensitive text": [
    "Найти и скрыть данные",
    "Buscar y cubrir datos",
    "Localizar e ocultar dados",
    "Daten finden und verdecken"
  ],
  "Text recognition runs on this device and can miss details.": ["Текст распознаётся на устройстве. Проверьте, всё ли скрыто.", "El texto se reconoce en tu dispositivo. Revisa si quedó algún dato visible.", "O texto é reconhecido neste dispositivo. Confira se algum dado ficou visível.", "Die Texterkennung läuft auf diesem Gerät. Prüfe, ob sie etwas übersehen hat."],
  "Approve and continue": [
    "Проверено, дальше",
    "Aprobar y seguir",
    "Aprovar e seguir",
    "Bestätigen und weiter"
  ],
  "Download ZIP": [
    "Скачать ZIP",
    "Descargar ZIP",
    "Baixar ZIP",
    "ZIP herunterladen"
  ],
  "File names": [
    "Имена файлов",
    "Nombres de archivo",
    "Nomes de arquivo",
    "Dateinamen"
  ],
  "Prefix": [
    "Префикс",
    "Prefijo",
    "Prefixo",
    "Präfix"
  ],
  "Include original names": [
    "Добавить исходные имена",
    "Incluir nombres originales",
    "Incluir nomes originais",
    "Originalnamen einschließen"
  ],
  "Saved templates": [
    "Мои шаблоны",
    "Mis plantillas",
    "Meus modelos",
    "Meine Vorlagen"
  ],
  "Template name": [
    "Название шаблона",
    "Nombre de plantilla",
    "Nome do modelo",
    "Vorlagenname"
  ],
  "Save template": [
    "Сохранить шаблон",
    "Guardar plantilla",
    "Salvar modelo",
    "Vorlage speichern"
  ],
  "Compare different sizes": [
    "Сравнить разные размеры",
    "Comparar tamaños distintos",
    "Comparar tamanhos diferentes",
    "Andere Größen vergleichen"
  ],
  "Choose previous image": [
    "Выбрать старый снимок",
    "Elegir imagen anterior",
    "Escolher imagem anterior",
    "Vorheriges Bild wählen"
  ],
  "Fits the reference to this image. Check alignment manually.": [
    "Старый снимок растянется до размера нового. Проверьте совпадение.",
    "Se ajusta la referencia al tamaño actual. Comprueba la alineación.",
    "A referência será redimensionada. Confira o alinhamento.",
    "Die Referenz wird skaliert. Ausrichtung prüfen."
  ],
  "Reviewed {n} of {total}": [
    "Проверено {n} из {total}",
    "Revisadas {n} de {total}",
    "Revisadas {n} de {total}",
    "Geprüft {n} von {total}"
  ],
  "Review for ZIP": [
    "Проверить для ZIP",
    "Revisar para ZIP",
    "Revisar para ZIP",
    "Für ZIP prüfen"
  ],
  "Check mask edges · {ids}": [
    "Возможен сдвиг у масок № {ids}",
    "Revisa bordes de máscaras · {ids}",
    "Confira bordas das máscaras · {ids}",
    "Maskenränder prüfen · {ids}"
  ],
  "ZIP too large. Use smaller sets.": ["Общий размер PNG больше 150 МиБ. Разделите серию на части.", "Los PNG superan los 150 MiB. Divide el lote en grupos más pequeños.", "Os PNGs ultrapassam 150 MiB. Divida o lote em grupos menores.", "Die PNG-Dateien überschreiten zusammen 150 MiB. Teile die Serie auf."],
  "Scanning locally…": [
    "Распознаём на устройстве…",
    "Analizando localmente…",
    "Analisando localmente…",
    "Lokale Suche läuft…"
  ],
  "Added {n} masks. Check for misses.": ["Новых масок: {n}. Проверьте, всё ли скрыто.", "Máscaras añadidas: {n}. Comprueba si quedan datos visibles.", "Máscaras adicionadas: {n}. Confira se algum dado ficou visível.", "Neue Abdeckungen: {n}. Prüfe, ob noch Daten sichtbar sind."],
  "Possible clipped text at {points}": ["Возможно, текст обрезан рядом с {points}.", "Puede que el texto esté cortado cerca de {points}.", "O texto pode estar cortado perto de {points}.", "Bei {points} könnte Text abgeschnitten sein."],
  "Scan failed. Check manually.": ["Не удалось распознать текст. Проверьте снимок вручную.", "No se pudo reconocer el texto. Revisa la imagen manualmente.", "Não foi possível reconhecer o texto. Confira a imagem manualmente.", "Die Texterkennung ist fehlgeschlagen. Prüfe das Bild selbst."],
  "Discard reviewed images?": [
    "Закрыть без сохранения ZIP?",
    "¿Cerrar sin guardar ZIP?",
    "Fechar sem salvar ZIP?",
    "Ohne ZIP schließen?"
  ],
  "Scan next images too": [
    "Искать и на следующих снимках",
    "Analizar las siguientes imágenes",
    "Analisar as próximas imagens",
    "Weitere Bilder auch prüfen"
  ],
  "Drop up to 30 screenshots here or paste one with Ctrl / ⌘ + V.": ["Перетащите до 30 снимков или вставьте один через Ctrl / ⌘ + V.", "Arrastra hasta 30 capturas o pega una con Ctrl / ⌘ + V.", "Arraste até 30 capturas ou cole uma com Ctrl / ⌘ + V.", "Bis zu 30 Bilder hier ablegen oder eins mit Strg / ⌘ + V einfügen."]
});

Object.assign(phrases,{
  "Open screenshots": [
    "Открыть снимки",
    "Abrir capturas",
    "Abrir capturas",
    "Bilder öffnen"
  ],
  "Apply layout to set": [
    "Применить разметку к серии",
    "Aplicar diseño al lote",
    "Aplicar modelo ao lote",
    "Vorlage auf Serie anwenden"
  ],
  "PNG export": ["Экспорт PNG", "Exportar PNG", "Exportar PNG", "PNG-Export"],
  "Image {i} of {total} · Reviewed {n}": [
    "Снимок {i} из {total} · Проверено {n}",
    "Imagen {i} de {total} · Revisadas {n}",
    "Imagem {i} de {total} · Revisadas {n}",
    "Bild {i} von {total} · Geprüft {n}"
  ],
  "Approve for ZIP": [
    "Подтвердить для ZIP",
    "Aprobar para ZIP",
    "Aprovar para ZIP",
    "Für ZIP bestätigen"
  ],
  "Download requested. Check your ZIP.": ["Проверьте ZIP в загрузках.", "Busca el ZIP en tus descargas.", "Procure o ZIP nos downloads.", "Suche in den Downloads nach der ZIP-Datei."],
  "Exclude failed images": [
    "Исключить файлы с ошибкой",
    "Excluir imágenes con errores",
    "Excluir imagens com erros",
    "Fehlerhafte Bilder ausschließen"
  ],
  "Exclude {n} failed files from ZIP?": [
    "Исключить из ZIP файлы с ошибкой ({n})?",
    "¿Excluir {n} archivos con errores del ZIP?",
    "Excluir {n} arquivos com erros do ZIP?",
    "{n} fehlerhafte Dateien ausschließen?"
  ],
  "Excluded · {n}": [
    "Исключено · {n}",
    "Excluidas · {n}",
    "Excluídas · {n}",
    "Ausgeschlossen · {n}"
  ]
});
