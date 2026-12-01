# Fuentes

| Archivo | Familia / peso | Uso |
|---|---|---|
| `thermal-a.woff2` / `.ttf` | ThermalA 400 | Font A de la térmica (celda 12 × 24 puntos): casi todo el ticket |
| `thermal-a-bold.woff2` / `.ttf` | ThermalA 700 | Solo la franja SALA (trazo 3 × 3 puntos) |
| `thermal-b.woff2` / `.ttf` | ThermalB 400 | Font B (celda 9 × 17): el talón |

ThermalA y ThermalB son fuentes bitmap dibujadas punto por punto para este proyecto, a partir de fotos de tickets
reales. No derivan de otra fuente. Cada punto de 180 dpi es un cuadrado de 100 unidades, y el UPM es el alto de la
celda: con `font-size = filas × 0.14111 mm` (A: 3.3867 mm, B: 2.3989 mm), cada punto mide exactamente 0.1411 mm.

Para regenerarlas, editá `tools/glyphs_a.txt` o `tools/glyphs_b.txt` y corré `tools/build_fonts.py` (las
instrucciones están en el encabezado del script).

Licencia: ThermalA y ThermalB, Copyright 2026, proyecto tickets-cine. Se distribuyen bajo la **SIL Open Font
License 1.1**, cuyo texto está en `OFL.txt`.
