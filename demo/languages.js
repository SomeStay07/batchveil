"use strict";
let language = "en";
const phrases = {
  "Examples": ["Примеры", "Ejemplos", "Exemplos", "Beispiele"],
  "One image": ["Один снимок", "Una imagen", "Uma imagem", "Ein Bild"],
  "Two images": ["Два снимка", "Dos imágenes", "Duas imagens", "Zwei Bilder"],
  "Reduce scaling noise · small changes may be hidden":["Уменьшить шум масштабирования · мелкие изменения могут быть скрыты","Reducir ruido de escala · puede ocultar cambios pequeños","Reduzir ruído de escala · pode ocultar pequenas diferenças","Skalierungsrauschen reduzieren · kleine Änderungen können fehlen"],
  "Transparent image · Check on dark background":["Есть прозрачность · Проверить на тёмном фоне","Hay transparencia · Ver con fondo oscuro","Há transparência · Ver em fundo escuro","Transparenz · Auf dunklem Hintergrund prüfen"],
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
  "Open a PNG, JPEG or WebP, or try the example.": [
    "Откройте PNG, JPEG, WebP или пример.",
    "Abre un PNG, JPEG o WebP o prueba el ejemplo.",
    "Abra um PNG, JPEG ou WebP ou use o exemplo.",
    "Öffne eine PNG-, JPEG- oder WebP-Datei oder das Beispiel."
  ],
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
  "Save your work before leaving this set.": ["Скачайте результат до закрытия серии.", "Descarga el resultado antes de cerrar el lote.", "Baixe o resultado antes de fechar o lote.", "Bilder vor dem Schließen der Serie speichern."],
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
  "I checked the image and all masks.": ["Снимок и все маски проверены.", "He revisado la imagen y las máscaras.", "Conferi a imagem e as máscaras.", "Bild und Masken geprüft."],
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
  "Check for visible personal details. The PNG contains only the final image.": ["Проверьте, что личные данные скрыты. В PNG попадёт только итоговое изображение.", "Comprueba que no se vean datos privados. El PNG solo contiene la imagen final.", "Confira se os dados estão ocultos. O PNG contém apenas a imagem final.", "Prüfe, ob private Daten verdeckt sind. Die PNG-Datei enthält nur das fertige Bild."],
  "Layout": [
    "Разметка",
    "Plantilla",
    "Modelo",
    "Vorlage"
  ],
  "Import JSON": ["Импорт JSON", "Importar JSON", "Importar JSON", "JSON laden"],
  "Export JSON": ["Экспорт JSON", "Exportar JSON", "Exportar JSON", "JSON exportieren"],
  "The JSON file saves the filename, dimensions and positions without the image.": ["В JSON сохранятся имя файла, размеры и координаты без самого снимка.", "El JSON guarda el nombre, las dimensiones y las posiciones sin la imagen.", "O JSON guarda o nome, o tamanho e as posições sem a imagem.", "Die JSON-Datei enthält Dateinamen, Maße und Positionen ohne Bild."],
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
  "Local processing · Closing this tab discards unsaved work.": [
    "Обработка на устройстве. При закрытии вкладки несохранённые правки пропадут.",
    "Procesamiento local. Al cerrar la pestaña se pierden los cambios sin guardar.",
    "Processamento local. Fechar a aba descarta edições não salvas.",
    "Lokale Verarbeitung. Beim Schließen gehen ungespeicherte Änderungen verloren."
  ],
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
  "Draw a mask. Drag its center to move or its edges to resize.": [
    "Тяните маску за центр, чтобы сдвинуть, или за край, чтобы изменить размер.",
    "Dibuja una máscara. Arrastra el centro para moverla o los bordes para cambiar su tamaño.",
    "Desenhe uma máscara. Arraste o centro para mover ou as bordas para redimensionar.",
    "Maske zeichnen. Zum Verschieben die Mitte ziehen, zum Skalieren den Rand."
  ],
  "Click to place the next numbered marker.": [
    "Нажмите на снимок, чтобы поставить номер.",
    "Haz clic para colocar el siguiente número.",
    "Clique para inserir o próximo número.",
    "Klicke für die nächste Nummer."
  ],
  "Drag to select the area to export.": [
    "Выделите область для экспорта.",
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
  "Compare the two releases with this layout.": [
    "Маски скрывают одни и те же участки на обоих снимках.",
    "Compara las dos versiones con la misma plantilla.",
    "Compare as duas versões com o mesmo modelo.",
    "Vergleiche beide Versionen mit derselben Vorlage."
  ],
  "Replace with a same-size image to compare releases.": [
    "Для сравнения замените снимок на другой такого же размера.",
    "Reemplaza la imagen por otra del mismo tamaño para comparar.",
    "Substitua por outra imagem do mesmo tamanho para comparar.",
    "Ersetze das Bild durch ein gleich großes zum Vergleichen."
  ],
  "{n} changed areas in the crop. Check mask positions manually.": [
    "Подсвечено областей — {n}. Проверьте края масок.",
    "Zonas cambiadas en el recorte — {n}. Revisa la posición de las máscaras.",
    "Áreas alteradas no recorte — {n}. Confira as posições das máscaras.",
    "Geänderte Bereiche im Ausschnitt — {n}. Prüfe die Abdeckungen."
  ],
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
  "Limit of 100 annotations reached.": [
    "На снимке уже 100 пометок.",
    "Límite de 100 anotaciones.",
    "Limite de 100 anotações.",
    "100 Markierungen erreicht."
  ],
  "Select a valid BatchVeil layout.": [
    "Выберите разметку BatchVeil.",
    "Elige una plantilla de BatchVeil.",
    "Escolha um modelo do BatchVeil.",
    "Wähle eine BatchVeil-Vorlage."
  ],
  "Layout dimensions differ. Use the original window size and zoom.": [
    "Размеры отличаются. Верните прежний размер окна и масштаб.",
    "Las dimensiones difieren. Recupera el tamaño y el zoom originales.",
    "Dimensões diferentes. Restaure o tamanho e o zoom originais.",
    "Maße stimmen nicht. Stelle Fenstergröße und Zoom wieder her."
  ],
  "Invalid layout file.": [
    "Некорректный файл разметки.",
    "Plantilla no válida.",
    "Modelo inválido.",
    "Ungültige Vorlage."
  ],
  "Annotation outside the image.": [
    "Пометка за пределами кадра.",
    "Anotación fuera de la imagen.",
    "Anotação fora da imagem.",
    "Markierung außerhalb des Bildes."
  ],
  "Invalid mask or crop.": [
    "Проверьте границы маски или обрезки.",
    "Revisa la máscara o el recorte.",
    "Confira a máscara ou o recorte.",
    "Abdeckung oder Ausschnitt ungültig."
  ],
  "Unknown annotation type.": [
    "Неизвестный тип пометки.",
    "Tipo de anotación desconocido.",
    "Tipo de anotação desconhecido.",
    "Unbekannte Markierung."
  ],
  "Use an image up to 20 megapixels, at most 10,000 pixels per side.": [
    "До 20 Мп и 10 000 пикселей по каждой стороне.",
    "Hasta 20 MP y 10 000 píxeles por lado.",
    "Até 20 MP e 10.000 pixels por lado.",
    "Maximal 20 MP und 10.000 Pixel pro Seite."
  ],
  "Use a PNG, JPEG or WebP under 30 MB.": [
    "Нужен PNG, JPEG или WebP до 30 МБ.",
    "Usa PNG, JPEG o WebP de hasta 30 MB.",
    "Use PNG, JPEG ou WebP de até 30 MB.",
    "PNG, JPEG oder WebP bis 30 MB verwenden."
  ],
  "Image could not be decoded.": [
    "Не удалось прочитать изображение.",
    "No se pudo leer la imagen.",
    "Não foi possível ler a imagem.",
    "Bild konnte nicht geöffnet werden."
  ],
  "Size mismatch. Match the first image’s size and zoom, or use Open image to start over.": [
    "Размеры отличаются. Верните исходный масштаб или нажмите «Открыть файл».",
    "El tamaño difiere. Ajusta el zoom o pulsa Abrir imagen.",
    "Tamanho diferente. Ajuste o zoom ou use Abrir imagem.",
    "Größe stimmt nicht. Zoom anpassen oder Bild öffnen wählen."
  ],
  "Layout reapplied. Check every mask for shifted content.": [
    "Разметка перенесена. Проверьте, остались ли данные под масками.",
    "Plantilla aplicada. Revisa si los datos se movieron.",
    "Modelo aplicado. Verifique se os dados mudaram de lugar.",
    "Vorlage angewendet. Prüfe, ob die Abdeckungen noch passen."
  ],
  "Drag over any details you need to hide.": [
    "Выделите данные, которые нужно скрыть.",
    "Arrastra sobre los datos que quieras ocultar.",
    "Arraste sobre os dados que quiser ocultar.",
    "Überdecke private Angaben durch Ziehen."
  ],
  "Layout file is too large.": [
    "Файл разметки слишком большой.",
    "Plantilla demasiado grande.",
    "Modelo muito grande.",
    "Vorlagendatei zu groß."
  ],
  "PNG export failed.": [
    "Не удалось создать PNG.",
    "Error al crear el PNG.",
    "Falha ao criar o PNG.",
    "PNG-Export fehlgeschlagen."
  ],
  "Download requested for {name}": [
    "Запрошена загрузка {name}",
    "Descarga solicitada para {name}",
    "Download solicitado para {name}",
    "Download für {name} gestartet"
  ],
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
  "Duplicate output names. Include the language in each filename.": [
    "Имена совпадают. Добавьте код языка в имя каждого файла.",
    "Nombres duplicados. Añade el idioma a cada nombre.",
    "Nomes repetidos. Inclua o idioma em cada nome.",
    "Doppelte Dateinamen. Ergänze das Sprachkürzel."
  ],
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
    "Сбросить несохранённые изменения?",
    "¿Descartar cambios sin guardar?",
    "Descartar alterações não salvas?",
    "Ungespeicherte Änderungen verwerfen?"
  ],
  "Local storage unavailable.": [
    "Локальное хранилище недоступно.",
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
  "Drop one file outside a set.": [
    "Перетащите один файл вне серии.",
    "Arrastra un archivo fuera del lote.",
    "Arraste um arquivo fora do lote.",
    "Außerhalb einer Serie eine Datei ablegen."
  ],
  "Example only. Compare Previous and Current, then preview the new image.": [
    "В примере скрыта почта. Нажмите «Было», чтобы увидеть прошлую версию.",
    "Ejemplo. Compara Anterior y Actual y revisa el resultado.",
    "Exemplo. Compare Anterior e Atual e confira o resultado.",
    "Beispiel. Vergleiche Vorher und Nachher und öffne die Vorschau."
  ],
  "Capture expired. Click the extension on the source tab again.": [
    "Срок снимка истёк. Нажмите значок расширения в исходной вкладке ещё раз.",
    "La captura caducó. Pulsa la extensión en la pestaña original.",
    "A captura expirou. Clique na extensão na aba original.",
    "Aufnahme abgelaufen. Klicke im ursprünglichen Tab erneut auf die Erweiterung."
  ],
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

function translate(key, values={}) {
  const index = ["ru","es","pt_BR","de"].indexOf(language);
  const text = phrases[key]?.[index] ?? key;
  return text.replace(/[{](\w+)[}]/g, (_, name) => values[name] ?? "");
}

Object.assign(phrases,{
  "Find and mask sensitive text": [
    "Найти и скрыть данные",
    "Buscar y cubrir datos",
    "Localizar e ocultar dados",
    "Daten finden und verdecken"
  ],
  "Text recognition runs on this device and can miss details.": ["Поиск работает на устройстве. Возможны пропуски.", "La detección se ejecuta en tu dispositivo y puede omitir datos.", "O reconhecimento é local e pode deixar passar dados.", "Die lokale Texterkennung kann Angaben übersehen."],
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
  "ZIP too large. Use smaller sets.": [
    "ZIP больше 150 МБ. Разделите серию.",
    "ZIP demasiado grande. Divide la serie.",
    "ZIP muito grande. Divida o lote.",
    "ZIP zu groß. Serie aufteilen."
  ],
  "Scanning locally…": [
    "Распознаём на устройстве…",
    "Analizando localmente…",
    "Analisando localmente…",
    "Lokale Suche läuft…"
  ],
  "Added {n} masks. Check for misses.": [
    "Добавлено масок — {n}. Проверьте, всё ли скрыто.",
    "Máscaras nuevas · {n}. Revisa la imagen.",
    "Novas máscaras · {n}. Confira a imagem.",
    "Neue Masken · {n}. Bild prüfen."
  ],
  "Possible clipped text at {points}": [
    "Проверьте обрезку текста в точках {points}",
    "Posible texto cortado en {points}",
    "Possível texto cortado em {points}",
    "Text eventuell abgeschnitten bei {points}"
  ],
  "Scan failed. Check manually.": [
    "Поиск не удался. Проверьте вручную.",
    "Falló el análisis. Revisa manualmente.",
    "Falha na análise. Confira manualmente.",
    "Suche fehlgeschlagen. Manuell prüfen."
  ],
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
  "Download requested. Check your ZIP.": [
    "Скачивание запрошено. Проверьте ZIP.",
    "Descarga solicitada. Revisa el ZIP.",
    "Download solicitado. Confira o ZIP.",
    "Download angefordert. ZIP prüfen."
  ],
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
