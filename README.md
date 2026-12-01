# Generador de tickets

Web estática (HTML + CSS + JS vanilla, sin build ni backend) que genera talones "TALON ESPECTADOR" de Cinemark Argentina como recuerdo coleccionable y los arma en hojas A4 de 6 tickets (3 × 2) para imprimir a tamaño real o descargar como PDF.

> **Aviso:** es un recuerdo ficticio. No es un ticket válido y no sirve como entrada. Cinemark es marca de sus titulares; este proyecto no tiene relación con la empresa.

## Cómo usar

1. Abrí `index.html` con doble clic, o servilo con cualquier servidor estático (por ejemplo `python3 -m http.server` en esta carpeta).
2. Completá los campos obligatorios: **Película**, **Cine**, **Fecha** y **Hora** de la función. La vista previa se actualiza en vivo.
3. **Entrada sin cargo** (suscripción, invitación o promo) imprime el precio como `$00.00-Lect`; al apagarla vuelven los valores generados.
4. Si querés cambiar algo más (sala, fila, butaca, precio, medio de pago, promo, BOC, Trans, UserID, dirección, CUIT, COD INCAA, CE...), abrí **Más datos del ticket**. Todo viene precargado con valores generados. Un campo que editás a mano no se pisa al cambiar otro campo.
5. **Sortear de nuevo** (dentro de Más datos del ticket) vuelve a sortear los valores aleatorios y borra las ediciones manuales. No toca los campos obligatorios.
6. **Efecto térmico** (arriba de la vista previa, activado por defecto) aplica el look de papel térmico.
7. **Agregar a la hoja** (o Enter) guarda el ticket en la lista. La lista se guarda en el navegador (localStorage) y se puede quitar cada ticket o vaciarla.
8. Tras agregar, el formulario queda con el ticket "compañero" (misma película, función, sala, precio, medio de pago y compra) con la butaca siguiente y el BOC y Trans +1, como si fueran entradas compradas juntas. Cambiar película, cine, fecha u hora, o **Sortear de nuevo**, corta esa serie.

## Descargar PDF o imprimir

Hay dos botones en la sección de la hoja:

- **Descargar PDF** (recomendado para llevar a una copistería): genera un PDF A4 con la misma hoja (6 por página, grilla 3 × 2, marcas de corte y línea de troquelado), una página por hoja, con el nombre `tickets-AAAA-MM-DD.pdf`. Siempre se descarga directo en el navegador (también en el celular). Si la lista está vacía, descarga el ticket actual solo.
  - La primera vez necesita **conexión**: el PDF usa dos librerías del CDN (jsPDF y html-to-image), que el navegador guarda después.
  - Pedí la copia con **escala 100 % / tamaño real, en A4**. Los tickets se rasterizan a 600 dpi.
  - Si abrís `index.html` con doble clic (`file://`), algunos navegadores no pueden leer las fuentes térmicas para el PDF. En ese caso usá `dist/tickets-cine.html` (fuentes embebidas) o un servidor local.
- **Imprimir**: abre el diálogo de impresión del navegador. Si la lista está vacía, imprime el ticket actual solo.
  1. En el diálogo: papel **A4**, márgenes **ninguno** o predeterminados, escala **100 %** ("Tamaño real", nunca "Ajustar a la página") y activá **"Gráficos de fondo"**.
  2. Para guardar como PDF con el diálogo, elegí "Guardar como PDF" como destino. El ticket mide 49 × 123 mm, así que verificá con regla que la franja SALA mida 40.6 mm.

El troquelado (línea punteada gris claro sobre el borde de cada ticket) aparece solo en la hoja impresa y en el PDF, no en la vista previa.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | La UI. Carga `design/ticket.css`, `app.css`, `data/cinemas.js`, `js/generator.js` y `app.js`. |
| `app.css` | Estilos de la UI y de la hoja de impresión (grilla y marcas de corte de `design/print-sheet.html`). |
| `app.js` | UI: formulario, avanzado, vista previa, lista, localStorage, descarga del PDF e impresión. |
| `js/sheet-layout.js` | Geometría pura de la hoja A4 (posiciones, páginas, marcas de corte, troquelado, nombre del PDF). Expuesta en `window.SheetLayout`. |
| `js/pdf-export.js` | Arma el PDF: carga jsPDF y html-to-image desde el CDN la primera vez, rasteriza cada ticket y entrega el archivo. Expuesta en `window.TicketPdf`. |
| `js/generator.js` | Lógica pura, sin DOM. Expuesta en `window.TicketGen` (y `module.exports` en Node). |
| `design/ticket.css` | Estilo del ticket (no modificado; se linkea desde `design/`). |
| `data/cinemas.json` | Fuente de datos de los 24 complejos. |
| `data/cinemas.js` | Mismo contenido en formato script (`window.CINEMAS = {...}`), para poder abrir la web con doble clic (`file://` no permite `fetch` de JSON). |
| `data/RESEARCH.md` | Investigación detrás de los datos, BOC, precios y medios de pago. |
| `fonts/` | Fuentes térmicas ThermalA (400 y 700) y ThermalB (woff2 y ttf), y `OFL.txt`, para funcionar offline. |

### Funciones puras de `js/generator.js`

- `fitTitleParts(movie, version)` / `fitTitle`: título en mayúsculas, sin tildes, máximo 2 líneas de 24 caracteres con la versión siempre al final.
- `formatVersion(lang, format)`: "SUB", "CAS", "SUB 3D" (el 2D no se imprime).
- `formatPrice`, `normalizePrice`, `priceLine`: formato `$22800.00` y línea de precio recortada a 24 caracteres.
- `buildBoc`, `functionNumber`, `rateCode`, `incaaCode`: BOC de 19 caracteres y código INCAA.
- `makeRandom(rng)`, `resolveTicket(input, rnd, overrides)`: calcula todos los campos a partir de la función, los valores aleatorios y las ediciones manuales.

Se pueden testear desde Node con `require('./js/generator.js')`. `js/sheet-layout.js` también se puede cargar desde Node.

## Regenerar `data/cinemas.js`

Cada vez que cambies `data/cinemas.json`, regenerá el archivo script (desde la raíz del proyecto):

```sh
(printf 'window.CINEMAS = '; cat data/cinemas.json; printf ';\n') > data/cinemas.js
```

## Fuentes de datos

- Complejos, direcciones, CUIT, CE y formatos: sitio oficial de Cinemark (`cinemark.com.ar/cines`, `/precios`), Boletín Oficial, BAFILMA y Cinema Treasures. Detalle y confianza por dato en `data/cinemas.json` y `data/RESEARCH.md`.
- Tipografía: ThermalA y ThermalB, fuentes bitmap del proyecto (SIL Open Font License 1.1). Ver `fonts/README.md`.

## Limitaciones conocidas

- Los códigos INCAA se conocen solo para algunas salas. Para el resto se genera un código determinístico (mismo complejo y sala, mismo código), que es ficticio.
- El número de función, el código de tarifa de 2 letras y el correlativo del BOC son heurísticas (ver `data/RESEARCH.md`, §4).
- Los nombres de complejo impresos son los de la web actual. Para los ex-Hoyts no se confirmó el nombre post-rebrand; el campo "Nombre del complejo" permite cambiarlo.

## Tests

```bash
npm install   # instala jsdom (solo para los tests de interfaz)
npm test
```

Sin jsdom, los tests de interfaz se saltean y el resto corre igual. También podés apuntar a una instalación existente con `JSDOM_PATH=/ruta/a/node_modules/jsdom npm test`.

- `tests/sheet-layout.test.js`: posiciones de la grilla, cantidad de hojas, marcas de corte, troquelado y nombre del PDF.
- `tests/pdf-ui.test.js`: descarga del PDF en jsdom con jsPDF y html-to-image simulados (addImage, addPage, marcas y nombre de archivo). No genera un PDF real: eso se verifica en el navegador.

## Un solo archivo

```bash
python3 tools/build_single.py
```

Las librerías del PDF siguen viniendo del CDN, así que la primera descarga del PDF en ese archivo necesita conexión.

Genera `dist/tickets-cine.html` con CSS, JS, datos y fuentes del ticket embebidos, para abrirlo en el celular o compartirlo.
