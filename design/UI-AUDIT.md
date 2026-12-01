# Auditoría de UI: síntomas de "UI genérica" y cómo se resolvieron

Alcance: la interfaz (index.html, app.css, parte de UI de app.js). El ticket (design/ticket.css, markup `.ticket__*`, js/generator.js, fuentes del ticket) y el CSS de impresión quedan fuera y no se tocaron.

Severidad: **Alta** = afecta la tarea principal o la accesibilidad; **Media** = debilita la identidad o la claridad; **Baja** = pulido.

## Diagnóstico (estado anterior)

| # | Síntoma | Dónde | Sev. | Arreglo aplicado |
|---|---|---|---|---|
| 1 | **La vista previa no es protagonista.** Columna fija de 360 px, mismo peso visual que el formulario, metida en una tarjeta blanca igual a las demás. El objeto que la gente viene a buscar parece un widget lateral. | `.layout`, `.preview-panel` | Alta | La vista previa ocupa la columna ancha, en un "escenario" oscuro (la sala a oscuras) donde el papel blanco es lo único iluminado. Pegajosa en desktop, a toda altura; en mobile va arriba con alto acotado. Debajo, la escala real (49 × 123 mm y el % en pantalla). |
| 2 | **Todo es una tarjeta blanca redondeada con borde gris.** Panel del form, panel de preview, ítems de lista, avanzado: el mismo contenedor genérico repetido. | `.panel`, `.list__item`, `.advanced` | Media | Sin tarjetas. La página es una hoja: secciones separadas por filetes finos y rótulos, como un formulario impreso. El único "objeto" con volumen es el ticket. |
| 3 | **Tipografía de sistema por defecto** (`system-ui`), sin voz ni jerarquía: h1 de 1.35 rem, títulos de panel de 1 rem en el mismo peso. | `html, body`, `.app__header h1` | Media | Archivo (Omnibus-Type, fundición de Buenos Aires), variable en ancho y peso: condensada y pesada para el título y los rótulos (tono de marquesina de boletería), normal para el cuerpo. Escala de 4 pasos con tokens. |
| 4 | **Emoji en un botón** (`🎲 Regenerar`) y en el README. Ruido de "app de IA". | `#btn-regen` | Media | "Sortear de nuevo", con la consecuencia explícita al lado: "borra lo que editaste a mano". |
| 5 | **Borde punteado** para "Avanzado", el recurso más reconocible de las UIs generadas. | `.advanced` | Baja | Divulgación con filete superior, indicador +/−, y resumen útil ("sala, butaca, precio, BOC… se generan solos"). |
| 6 | **Botones gemelos**: "Agregar" e "Imprimir" del mismo tamaño, lado a lado, aunque pertenecen a momentos distintos (armar un ticket vs. imprimir la hoja). | `.actions` | Alta | "Agregar a la hoja" es la acción primaria del formulario (y responde a Enter). "Imprimir / Guardar PDF" vive en la sección Hoja, junto a la nota de impresión que la condiciona. |
| 7 | **La nota de impresión está lejos de donde se usa** y es una línea gris chica que nadie lee; si falla, el ticket sale a otra escala. | `.hint` | Alta | Nota en forma de checklist corto pegada al botón de imprimir: Escala 100 % / Tamaño real, Márgenes: ninguno, Gráficos de fondo: activado. |
| 8 | **Estados de foco inconsistentes**: `input:focus` con outline azul genérico (#4a6fd1) que no pertenece a la paleta; checkbox nativo de 18 px. | `input:focus…` | Alta | `:focus-visible` con anillo de 2 px en el color de acento + separación, en todos los controles (incluido `summary` y los switches). |
| 9 | **Tamaños táctiles chicos**: botones de 42 px, "Quitar" de 32 px, checkbox de 18 px. | `.btn`, `.btn--small`, `.toggle input` | Alta | Mínimo 44 px en botones, inputs, switches y "Quitar". |
| 10 | **Validación pobre**: un único mensaje rojo abajo del todo; el campo con problema no se marca ni recibe foco; `:invalid:not(:placeholder-shown)` pinta en rojo inputs que nunca tuvieron placeholder. | `#msg`, CSS de `:invalid` | Alta | `aria-invalid` + borde y rótulo en color de error en el campo culpable, foco al campo, mensaje anunciado (`role=status`), y se limpia apenas se corrige. |
| 11 | **Sin modo oscuro** y colores sueltos fuera de tokens (#c9c5be, #aca8a1, #f6f5f2, #fffbf0, #8a6d1f, #2f6b3b…). | `app.css` | Media | Paleta restringida en `:root` (papel, tinta, tinta tenue, filete, acento, error, ok, escenario) y modo oscuro con `prefers-color-scheme`. Contrastes de texto AA verificados. |
| 12 | **Microcopy redundante o vago**: "Datos de la función" + "Generá un talón de recuerdo, sumalo a la hoja y armá tus tickets…" repiten lo que ya dice la interfaz; "(se completan solos)" no dice qué. | header, `summary` | Baja | Bajada de una línea que dice qué es y para qué ("impreso a tamaño real para tu colección"). Rótulos cortos y concretos. |
| 13 | **Lista sin contexto de hoja**: no dice en qué hoja ni lugar cae cada ticket ni cuántos lugares quedan, aunque la hoja es de 6. Los botones "Quitar" no dicen qué quitan para lectores de pantalla. | `renderList` | Media | Cada ítem muestra "Hoja N · lugar M"; el resumen agrega cuántos lugares quedan en la última hoja; `aria-label` con el título en "Quitar". |
| 14 | **El toggle térmico está mezclado con los datos** aunque es una opción de cómo se ve (y se imprime) el ticket. | `.toggle` | Baja | Pasa a la barra del escenario, junto a la vista previa que modifica. |
| 15 | **Falta el caso "entrada sin cargo"** (suscripción, invitación, promo): había que entrar a Avanzado y tipear precio y medio a mano. | formulario | Media | Switch "Entrada sin cargo" en el formulario principal: imprime `$00.00-Lect`; al apagarlo vuelven los valores generados. |
| 16 | **Disclaimer centrado y flotando** al pie, desconectado. | `.app__footer` | Baja | Se mantiene discreto, alineado con el contenido, como letra chica de talón. |
| 17 | **Sin `prefers-reduced-motion` ni `color-scheme`**; los controles nativos (date/time/select) quedaban claros en cualquier tema. | global | Baja | `color-scheme: light dark` y transiciones solo si no se pide movimiento reducido. |

## Dirección visual: "Sala a oscuras, boletería con luz"

- **Idea:** la página es el mostrador de la boletería (papel, tinta, filetes, rótulos condensados); la vista previa es la sala: un fondo casi negro donde el talón blanco es el único objeto con luz. No hay texturas falsas, ni perforados decorativos, ni sellos de goma: el único papel "de verdad" es el ticket, y por eso se destaca.
- **Tipografía:** Archivo (variable, ancho 62–125). Condensada 800 para el título y los rótulos de sección; normal 400/600 para el cuerpo y los campos. Nunca la monoespaciada del ticket.
- **Color:** tinta casi negra sobre papel cálido; un único acento (naranja quemado, el de la luz de sala) para la acción primaria, el foco y lo editado a mano. Error y ok con tonos propios. Modo oscuro invierte papel/tinta y mantiene el escenario más oscuro que la página.
- **Forma:** radios de 3 px (papel cortado, no burbujas), filetes de 1 px, sin sombras salvo la del ticket.
- **Layout:** desktop con formulario angosto a la izquierda y escenario pegajoso a la derecha, a toda altura; mobile 360 px con el ticket arriba (alto acotado), sin scroll horizontal.

## Pendientes fuera de alcance

- Fuente de la UI servida por Google Fonts: sin conexión cae a la pila de respaldo (Archivo Narrow / Arial Narrow / system-ui). Para uso 100 % offline conviene autoalojar Archivo en `fonts/ui-archivo-*.woff2`.
- Al agregar varios tickets seguidos sin "Sortear de nuevo", todos comparten sala/butaca/BOC/Trans aleatorios. Re-sortear al agregar sería un cambio funcional; queda propuesto.
