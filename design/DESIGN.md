# Talón espectador Cinemark: especificación de diseño

Recreación a tamaño real del ticket térmico de Cinemark Argentina, para imprimir en A4 al 100 % y recortar.
Archivos: `ticket.css` (componente), `ticket-template.html` (ejemplos), `print-sheet.html` (hoja A4),
`preview.png` (render ×4), `preview-vs-referencia.png` (foto real a la izquierda, render a la derecha, misma escala),
`preview-pixel-zoom.png` (foto macro contra render ampliado: se ven los puntos) y `preview-sheet.png`.
Fuentes: `../fonts/thermal-*.woff2`, generadas desde `../tools/` (ver §2).

## 1. Cómo se armó el ticket real

Medí la foto de referencia en píxeles (≈ 8.9 px/mm en la parte superior) y las medidas coinciden con una
impresora térmica ESC/POS de **180 dpi**, tipo Epson TM-T88 (1 dot = 0.1411 mm):

| Elemento ESC/POS | Dots | mm | Medido en la foto |
|---|---|---|---|
| Font A (celda) | 12 × 24 | 1.693 × 3.39 | paso 1.67–1.8 mm |
| Font B (celda) | 9 × 17 | 1.270 × 2.40 | paso 1.23–1.28 mm |
| Interlineado por defecto | 30 | 4.233 | 4.0–4.3 mm |
| Fila de doble alto | 48 | 6.77 | 6.4–6.9 mm |
| Ancho de impresión | 24 col. de Font A | 40.6 | franja SALA ≈ 42 mm |

Todo el ticket usa **una sola fuente bitmap monoespaciada**. Los textos grandes son la misma fuente con el
alto multiplicado (y el ancho, en SALA). Por eso el título y la fecha tienen exactamente el mismo paso
horizontal que "TALON ESPECTADOR". No es una fuente condensada distinta.

## 2. Tipografía: ThermalA / ThermalB (bitmap propio)

En el ticket real la letra está **formada por puntos** de la térmica, sin curvas. Por eso no se usa una fuente
vectorial "parecida": se dibujaron las dos fuentes de la impresora punto por punto, comparándolas con las fotos
macro (`referencia-caballito-*-macro.webp`), y se compilaron a fuentes donde **cada punto es un cuadrado exacto**
(contornos rectilíneos, puntos contiguos fusionados). Imprimen nítido y en vectores, a escala exacta.

| Familia | Archivo | Celda | Versal | Altura x | Desc. | Trazo |
|---|---|---|---|---|---|---|
| `ThermalA` 400 | `fonts/thermal-a.woff2` | 12 × 24 | 19 (filas 1–19) | 14 | 4 | vertical 2, horizontal 1 ("emphasized" ESC/POS) |
| `ThermalA` 700 | `fonts/thermal-a-bold.woff2` | 12 × 24 | 21 (filas 0–20) | — | — | 3 × 3, **solo para SALA** |
| `ThermalB` 400 | `fonts/thermal-b.woff2` | 9 × 17 | 14 (filas 0–13) | 10 | 3 | 1 punto (más liviana, como en la foto) |

- Glifos: ASCII imprimible completo + `Ñ ñ`. El `0` sin barra, la `1` con bandera y sin base, la `l` y la `i`
  con remate a la izquierda arriba, la `I` con remates, `/` que baja de la línea base.
- Fuente de verdad: `tools/glyphs_a.txt` y `tools/glyphs_b.txt` (mapas de `#` y `.`, editables a mano).
  `tools/build_fonts.py` los compila (instrucciones en el encabezado del script). Ver `fonts/README.md`.
- **Escala**: 180 dpi → 1 punto = 25.4 / 180 = **0.14111 mm**. 1 punto = 100 unidades y UPM = alto de la
  celda, así que `font-size = filas × 0.14111 mm`:
  - ThermalA: `--fs-a = 24 × --dot = 3.3867 mm` → 1ch = 12 puntos = **1.6933 mm**, versal 2.68 mm.
  - ThermalB: `--fs-b = 17 × --dot = 2.3989 mm` → 1ch = 9 puntos = **1.2700 mm**, versal 1.98 mm.
- **Ampliación ESC/POS** (siempre enteros): `.t-x` hace `font-size = base × --sy` y `transform: scaleX(--sx / --sy)`.
  Cada punto queda como un bloque exacto de `sx × sy` puntos. Título, fecha, FILA/BUT y promo: 1 × 2.
  SALA: 3 × 2 con el peso 700.
- La foto macro muestra que el título mide **exactamente el doble** que "TALON ESPECTADOR" (doble alto
  entero). La medición anterior de la versal chica (2.19 mm) estaba subestimada por el desenfoque: con 19
  puntos da 2.68 mm, y el doble alto 5.36 mm, que coincide con los 5.4 mm medidos en el título.
- Las letras de SALA en la foto son mucho más gruesas (fustes de ≈ 3 puntos base) que las del resto, por eso
  tienen su propio peso 700.
- Ya no se usa `-webkit-text-stroke`: engordaba y redondeaba los puntos. `font-synthesis: none` evita negritas
  falsas.
- Licencia: SIL OFL 1.1 (dibujo original, no derivado de otra fuente).

## 3. Medidas (mm, desde el borde superior del ticket)

Ticket: **49 × 123 mm** (`--ticket-w`, `--ticket-h`; el oficial va de 120 a 125 mm). No tiene borde visible
al imprimir.

| Bloque | Posición / alto | Fuente | Tamaño | Notas |
|---|---|---|---|---|
| Margen superior | 9.6 | — | — | la versal de TALON cae a ≈ 10.4 mm |
| Margen izquierdo | 3.8 (talón: 4.4) | — | — | `--pad-x`, `--pad-x-stub` |
| `TALON ESPECTADOR` | línea 4.233 | ThermalA | 3.3867 mm (24 puntos), versal 2.68 | fijo |
| `cinema_name` | línea 4.233 | Font A | ídem | mayúsculas/minúsculas tal cual |
| Franja **SALA** | +0.35 de aire, alto **7.0**, ancho **40.6** (24 col.) | ThermalA 700, ×3 ancho ×2 alto | versal 5.93 (42 puntos) | negra, texto blanco centrado, bajado 3 puntos |
| Título + versión | 1 o 2 filas de **6.8** | ThermalA ×2 alto | versal 5.36 (38 puntos) | ver §4 |
| Fecha y hora | fila de 6.8 | ThermalA ×2 alto | ídem | |
| Franja **FILA/BUT** | alto **7.0**, ancho = texto + 1 col. de aire por lado | ThermalA ×2 alto | versal 5.36 | negra, texto blanco |
| **Escalón** | **1.65 × 3.1**, pegado abajo a la izquierda de la franja | — | — | ver §6 |
| Precio-medio | +0.45 de aire, línea 4.233 | ThermalA | 3.3867 mm | |
| **Perforado** | a **56.5** (`--perf-y`) | — | — | guiones grises 0.2 mm; baja si el título ocupa 2 líneas |
| Talón: 5 líneas (BOC:, código, Trans, fecha compra, UserID) | +1.9, líneas de 4.233 | ThermalB | 2.3989 mm (17 puntos), versal 1.98 | |
| `promo` | fila de **7.4** | ThermalA ×2 alto | altura x 3.95 (28 puntos) | minúsculas tal cual |
| Dirección, CUIT, COD:INCAA, CE | líneas de 4.233 | ThermalB | 2.3989 mm | |
| Blanco inferior | ≈ 19 mm (con título de 1 línea) | | | |

Conversión: 1 pt = 0.3528 mm.

## 4. Formato de campos (`data-field`)

| Campo | Formato | Ejemplo | Regla |
|---|---|---|---|
| `cinema_name` | texto libre | `Caballito` | máx. 24 car.; respetar mayúsculas y minúsculas |
| `sala` | número sin ceros a la izquierda | `4`, `10` | máx. 2 car. (en SALA entran 8 celdas triples: "SALA" + espacio + 2 dígitos) |
| `title` | MAYÚSCULAS, sin tildes (la impresora no las tiene) | `MARTY SUPREMO` | ver truncado abajo |
| `version` | MAYÚSCULAS | `SUB`, `CAS 2D`, `SUB 3D` | va después del título, separado por 1 espacio |
| `show_date`, `purchase_date` | `DD/MM/AAAA` | `22/01/2026` | |
| `show_time`, `purchase_time` | `HH:MM` 24 h | `19:40` | 1 espacio entre fecha y hora |
| `row` | 2 dígitos con cero (`06`) o letra (`J`) | `06` | |
| `seat` | 2 dígitos con cero | `07` | |
| `price` | `$` + entero + `.` + 2 decimales, **con punto decimal** y sin separador de miles | `$00.00`, `$22800.00` | |
| `payment` | texto corto | `Lect`, `MercPago` | `price-payment` ≤ 24 car.; recortar `payment` |
| `boc` | 19 car. alfanuméricos | `0249182601221CA0006` | |
| `trans` | `NNNNNNNN/NNNN` | `02837306/0002` | precedido de `Trans:` sin espacio |
| `user_id` | número | `2936` | precedido de `UserID: ` |
| `promo` | minúsculas tal cual | `cine fan`, `lunes` | máx. 15 car. (×2.7 alto, ancho normal) |
| `address` | texto | `AV. La Plata 96 CAB` | máx. 32 car. (Font B) |
| `cuit` | `NN-NNNNNNNN-N` | `30-68730712-3` | |
| `incaa` | 6 dígitos | `024918` | precedido de `COD:INCAA ` |
| `ce` | `NNN-NNN` | `600-416` | precedido de `CE: ` |

Las etiquetas fijas (`TALON ESPECTADOR`, `SALA `, `FILA:`, ` BUT:`, `BOC:`, `Trans:`, `UserID: `, `CUIT: `,
`COD:INCAA `, `CE: `) quedan en la plantilla. Usar `-` entre precio y medio de pago.

### Título: envoltura y truncado

- **24 caracteres por línea, máximo 2 líneas (48 car.)**, contando `title + " " + version`.
- Se corta por palabras. Una palabra de más de 24 caracteres se parte (`overflow-wrap: anywhere`).
- El CSS recorta todo lo que pase de 2 líneas (`max-height: 2 filas`). Ese recorte es solo una red de
  seguridad: **la app tiene que truncar antes** y conservar siempre la versión al final:
  1. `max = 48 - len(version) - 1`.
  2. Si `len(title) > max`, cortar `title` en el último espacio que quede ≤ `max` (si no hay ningún espacio,
     cortar en `max`). No agregar "…": la impresora corta seco.
  3. Resultado: `TITLE + " " + VERSION`, todo en mayúsculas y sin tildes (`Á→A`, `Ñ→N`).
- Con 2 líneas, el bloque superior crece 6.8 mm y empuja el perforado y el talón hacia abajo, como en la
  impresora. Igual entra holgado en 123 mm.

## 5. Franjas negras

- **SALA**: siempre a todo el ancho de impresión (24 col. = 40.6 mm), 7.0 mm de alto, con el texto
  centrado y en triple ancho. Así "SALA 4" queda con una celda triple de aire a cada lado, igual que el real.
- **FILA/BUT**: tan ancha como el texto más 1 columna de aire a cada lado (`padding: 0 1ch`), alineada a la
  izquierda con el margen y con 7.0 mm de alto.
- El texto es blanco (`--paper`) sobre `--ink`.

## 6. El "escalón"

Debajo de la franja FILA/BUT, alineado a su borde izquierdo y sin separación, va un rectángulo negro de
**1 columna de ancho (1.65 mm) × 3.1 mm de alto** (`.ticket__step`, `--step-w`, `--step-h`). En la impresora
es el modo invertido "derramado" sobre la primera celda de la línea siguiente. Va siempre, sea cual sea el
largo de FILA/BUT, y no se mueve con el texto.

## 7. Efecto térmico (`.ticket--thermal`)

- La tinta pasa de `#000` a `#1d1c1f`, con un `text-shadow` de 0.03 mm (un quinto de punto): imita el
  sangrado mínimo del punto sin redondear los bloques.
- Un overlay `::after` con dos ruidos SVG (`feTurbulence`) pone motas blancas. Sobre el papel no se ven, pero
  en las franjas y en los trazos generan el *dropout* de puntos del cabezal que se ve en la foto. Encima van
  dos manchas y una banda de desvanecido (blanco con alpha del 12 al 28 %).
- Son solo imágenes de fondo: el texto sigue siendo vectorial. Sin la clase, el negro queda limpio.
- Clase opcional `.ticket--no-perf` para ocultar la línea de perforado.

## 8. Hoja A4 (`print-sheet.html`)

Área útil con margen seguro de 8 mm: 194 × 281 mm.

- Columnas: 4 × 49 = 196 > 194, así que entran **3** (3 × 49 + 2 × 6 = 159 mm).
- Filas: 3 × 123 = 369 > 281, así que entran **2** (2 × 123 + 6 = 252 mm). Tres filas no entran en vertical.
- Apaisado daría 5 × 1 = 5. **Elegí vertical 3 × 2 = 6 por hoja**.
- Separación de 6 mm y bloque centrado: márgenes reales de 25.5 mm a los lados y 22.5 mm arriba y abajo.
- Marcas de corte: 2 trazos por esquina, de 3 mm de largo, a 1 mm de la esquina y de 0.12 mm de grosor
  (SVG vectorial). Caen en la separación y nunca sobre el ticket.
- Alternativa densa, no implementada: 4 × 2 = 8 con márgenes de 7 mm y separación 0 (cortes compartidos).
  Exige corte muy preciso y queda debajo del margen seguro.

Configuración de impresión:
- `@page { size: A4; margin: 0 }`.
- Imprimir al **100 % / "Tamaño real"**, nunca con "Ajustar a la página".
- Las franjas usan `print-color-adjust: exact`. Si el navegador igual las omite, activar
  "Gráficos de fondo".
- Para verificar, medir con regla: el ancho de la franja SALA tiene que dar 40.6 mm y el ticket 49 mm.
