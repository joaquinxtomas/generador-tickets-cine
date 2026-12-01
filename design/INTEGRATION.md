# Integración de las fuentes pixel (ThermalA / ThermalB) en la app

**No hace falta cambiar el markup.** `ticketHtml()` en `app.js` arma exactamente la misma estructura que
`design/ticket-template.html` (clases `.ticket__*`, `.t-line`, `.t-x` y `data-field`). El nuevo `design/ticket.css`
funciona con ese HTML tal cual.

## Qué cambió en `design/ticket.css`

- Declara sus propias `@font-face` (`ThermalA` 400 y 700, `ThermalB` 400) con rutas relativas al CSS
  (`../fonts/thermal-*.woff2`). Como `index.html` ya carga `design/ticket.css`, las fuentes llegan solas.
- Usa `--dot: 0.141111mm`, `--fs-a: 24 × --dot` y `--fs-b: 17 × --dot`. Los multiplicadores ahora son enteros
  (`--dh: 2`, `--sala-sx: 3`, `--sala-sy: 2`, `--seat-sy: 2`, `--promo-sy: 2`).
- `.ticket__sala .t-x` usa `font-weight: 700` (ThermalA Bold) y `margin-top: 3 puntos`.
- El talón (`.ticket__stub .t-line`) usa `ThermalB`. El promo (`.ticket__promo`) usa `ThermalA`.
- Ya no hay `-webkit-text-stroke`. Hay `font-synthesis: none`.
- `.ticket--thermal` sigue igual, con el `text-shadow` bajado de 0.06 a 0.03 mm.

## Recomendado (opcional, para quien integre)

1. **Esperar las fuentes antes de imprimir.** En `app.js`, en el handler que llama `window.print()` (línea ≈ 445),
   conviene envolverlo así para que la vista de impresión nunca salga con la fuente de respaldo:
   ```js
   (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve())
     .then(function () { window.print(); });
   ```
   El `font-display: block` ya evita el parpadeo en pantalla.
2. **`fonts/fonts.css` (Share Tech Mono) ya no lo usa el ticket.** Si la UI nueva tampoco la usa, se puede sacar
   `<link rel="stylesheet" href="fonts/fonts.css">` de `index.html` y borrar `fonts/share-tech-mono-latin.woff2`.
   Si se saca, actualizar `README.md` (tabla de archivos y créditos): la tipografía del ticket es ThermalA/ThermalB
   (OFL 1.1, ver `fonts/README.md`).
3. **Texto del ticket:** las fuentes tienen ASCII imprimible + `Ñ ñ`. Cualquier otro carácter (tildes, `°`, `€`…)
   cae en la fuente de respaldo `monospace` y rompe la grilla. `js/generator.js` ya limpia el texto a ASCII para
   el título; conviene aplicar la misma limpieza a `cinema_name`, `address`, `payment` y `promo`.
4. Para pantalla, el texto escalado puede verse con bordes apenas suavizados por el antialias del navegador en
   tamaños chicos. Es solo pantalla: al imprimir son cuadrados exactos.
