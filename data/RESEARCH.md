# Investigación: complejos Cinemark Argentina y formato del "TALON ESPECTADOR"

Actualizado: 2026-11-30. Los datos estructurados están en `cinemas.json`.

## 1. Estado de la cadena (nov-2026)

- **Rebrand Hoyts → Cinemark (03/02/2026):** la marca Hoyts desapareció en Argentina. Los 23 complejos de la cadena operan desde entonces como "Cinemark", con los mismos beneficios y promos. Fuentes: [otroscines](https://otroscines.com/post/desaparece-la-marca-hoyts-y-todos-sus-complejos-en-argentina-pasan-a-llamarse-cinemark) y [Mercado](https://mercado.com.ar/marketing/ahora-hoyts-es-cinemark).
- **Apertura 2026:** Cinemark **Parque Brown**, en Factory Parque Brown (Villa Lugano, CABA). Abrió el 16/07/2026 con 5 salas y 986 butacas, y es un proyecto conjunto con Cencosud. Fuente: [Mercado](https://mercado.com.ar/negocios/cencosud-y-cinemark-inauguraron-en-factory-parque-brown-un-cine-de-cinco-salas).
- **Total actual: 24 complejos.** Coinciden con la lista oficial de [cinemark.com.ar/cines](https://www.cinemark.com.ar/cines) y la de [precios](https://www.cinemark.com.ar/precios).
- **Cierres:** no se encontró ningún cierre de Cinemark en 2024-2026.
- **Showcase:** Paramount Skydance puso en venta Showcase Argentina (7 complejos) en abril de 2026. Cinemark Hoyts (Linzor) aparece como interesado, pero no se encontró una compra cerrada a nov-2026, así que no se incluye.
- **Marca en el ticket:** ningún complejo se identifica hoy como "Hoyts X". En el JSON todos llevan `brand:"Cinemark"`. El campo `origin_brand` marca los 11 ex-Hoyts: Abasto, DOT, Unicenter, Morón, Quilmes, Temperley, Moreno, Rosario, Nuevo Centro, Patio Olmos y Salta Alto NOA. El campo `legacy_ticket_name` (ej. "Hoyts Moreno") sirve para recrear tickets anteriores a febrero de 2026.
- **Nombre exacto impreso arriba del ticket después del rebrand:** no lo pude verificar para los ex-Hoyts. Es probable que hoy se imprima "Moreno" (o "Cinemark Moreno"), pero no hay un ticket post-rebrand publicado que lo confirme.

## 2. Razones sociales, CUIT y CE

| Razón social | CUIT | CE (cód. empresa INCAA) | Fuente |
|---|---|---|---|
| CINEMARK ARGENTINA S.R.L. | 30-68730712-3 | 600-416 | [BO Disp. 932/2018](https://www.boletinoficial.gob.ar/detalleAviso/primera/194926/20181031) y ticket de Caballito |
| HOYTS GENERAL CINEMA DE ARGENTINA S.A. | 30-69345924-5 | 600-586 | [BO Res. 1285/2018](https://www.boletinoficial.gob.ar/detalleAviso/primera/190124/20180821), BO 2019 y ticket de Moreno |

- **"CE" es el código de empresa exhibidora del INCAA.** Está confirmado por el Boletín Oficial: "CINEMARK ARGENTINA S.R.L. (Código N° 600416)" y "hoyts general cinema de argentina S.A., código 600586".
- Ambas sociedades tienen domicilio en Beruti 3399 piso 5, CABA, y los T&C de promos las nombran como co-organizadoras.
- **Supuesto:** tras el rebrand, los ex-Hoyts siguen emitiendo con el CUIT y el CE de Hoyts General Cinema. No se encontró en el Boletín Oficial ningún cambio de denominación ni fusión, así que la confianza es **media**.

## 3. Código INCAA: es por SALA, no por complejo

Hallazgo clave: cada **sala (pantalla)** tiene su propio código INCAA de 6 dígitos. Las resoluciones de sorteos del BOC lo muestran así:

| Complejo | Sala | Código | Fuente |
|---|---|---|---|
| Caballito | 4 | 024918 | Ticket real 22/01/2026 |
| Moreno | 4 | 025178 | Ticket "Hoyts Moreno" (BOC del 16/07/2025) |
| Palermo | 10 | 025062 | Disp. INCAA 932/2018 ("SALA CINEMARK PALERMO 10 (Código N° 025062)") |
| Tortugas | 4 | 103468 | [BO 02/03/2016](https://www.boletinoficial.gob.ar/detalleAviso/primera/141647/20160302) |
| Quilmes | 5 | 103092 | [Res. INCAA 797/2017](https://www.boletinoficial.gob.ar/detalleAviso/primera/161657/20170406) |
| ¿ex-Hoyts? | 5 | 226340 | Res. INCAA 1285/2018 (no dice qué complejo; el sorteo fue en Hoyts NOA, Salta) |

- **Consecuencia para la web:** el "COD:INCAA" del pie cambia según la sala, y el BOC empieza con ese mismo código. Si el usuario elige otra sala, lo correcto sería otro código, que no conocemos.
- **Opciones:**
  - Usar el código conocido del complejo para cualquier sala, aunque sea inexacto.
  - Generar un código plausible: mismo prefijo de 3 dígitos y los últimos dígitos variando por sala.
- **Sin datos de códigos por sala:** no se encontró ningún listado público. El dataset SInCA/BAFILMA de salas trae dirección y cantidad de salas, pero no códigos, y el sitio de Fiscalización INCAA redirige a incaa.gob.ar.
- **Más códigos:** se pueden juntar de fotos de tickets en redes o de otras resoluciones de "premio incentivo BOC" en el Boletín Oficial (2016-2019).

## 4. Estructura del código BOC

**Normativa:** la Res. INCAA 3785/2013, Anexo I, art. 29 ([InfoLEG](https://servicios.infoleg.gob.ar/infolegInternet/anexos/220000-224999/224695/norma.htm)) dice que el BOC lleva una identificación alfanumérica formada por una **SERIE + NÚMERO CORRELATIVO** que no se repite. La serie es: código de sala (6) + año (2) + mes + día (2) + función (1 alfanumérico) + precio (1 alfanumérico), y el número correlativo tiene 4 dígitos. La Res. 1590/2014 admite una "Serie del BOC" de hasta 15 caracteres alfanuméricos. La norma de 2013 codificaba el mes con 1 carácter (1-9, a, b, c), pero los tickets reales usan 2 dígitos.

**Estructura deducida de los dos tickets (19 caracteres):**

```
024918 260122 1 CA 0006      (Caballito, 22/01/2026 19:40, Sala 4)
025178 250716 2 EA 0006      (Moreno,   16/07/2025,       Sala 4)
|----| |----| | || |--|
 sala  AAMMDD F PP  nro
```

- `sala` (6): código INCAA de la sala, igual al "COD:INCAA" del pie.
- `AAMMDD` (6): fecha **de la función** (en Caballito coincide con la fecha de la función).
- `F` (1): identificador de función o turno del día (1, 2, 3…; también puede ser alfanumérico). *Confianza media.*
- `PP` (2): código de categoría de precio o tarifa. La primera letra parece la tarifa (C, E…) y la segunda una subserie (A). *Confianza baja-media.*
- `nro` (4): correlativo dentro de esa serie (sala + fecha + función + precio), con ceros a la izquierda.

**Generador sugerido:**

```
sala + AAMMDD(función) + random("1".."6") + random("A".."F") + "A" + pad4(random(1..300))
```

**Ojo:** el ticket de Moreno es una recreación en Canva con fecha 23/11/2026, pero su BOC dice 250716. Ese BOC se copió de un ticket real de julio de 2025. En un ticket real, el AAMMDD del BOC debe coincidir con la fecha de la función.

## 5. Formato de Trans y UserID

| Ticket | Trans | Fecha/hora emisión | UserID |
|---|---|---|---|
| Caballito | `02837306/0002` | 22/01/2026 19:28 (12 min antes de la función) | `2936` |
| Moreno | `18929600/2345` | 23/11/2026 16:54 (16 min antes) | `-32630` |

- **`Trans: NNNNNNNN/NNNN`:**
  - La primera parte son 8 dígitos con ceros a la izquierda: el número de transacción del sistema de ventas. Es secuencial por complejo, y Moreno, con más volumen o más antigüedad, tiene un número más alto.
  - La segunda parte son 4 dígitos. Puede ser el número de terminal o caja, o el ítem dentro de la transacción. En Caballito, "0002" encaja con una boletería o terminal; en Moreno, "2345" parece un id de terminal o lote.
  - *Interpretación no confirmada.*
- **Fecha/hora debajo de Trans:** es el momento de la venta, no de la función, y suele ser unos minutos a unas horas antes.
- **`UserID`:** es el id del usuario o cajero del punto de venta, un entero.
  - Puede ser negativo (`-32630`, `User ID:-32630`). Esto sugiere un id de 16 bits con signo o un usuario "virtual" (venta web, app o tótem). Para ventas online o Mercado Pago conviene usar valores negativos; para boletería, positivos de 3-4 dígitos.
  - El formato varía: Caballito imprime "UserID: 2936" y el ticket de Hoyts "User ID:-32630".
- **Línea grande en minúsculas antes de la dirección:** es el nombre de la tarifa o promo aplicada. Ejemplos vistos: `cine fan` (Caballito) y `lunes` (Moreno). Otros plausibles: `miercoles`, `general`, `menor`, `jubilado`, `2x1`, `promo 50%`, `club black`.

## 6. Precios típicos 2026 (pesos, fuente oficial [cinemark.com.ar/precios](https://www.cinemark.com.ar/precios), nov-2026)

La página aclara que los precios no incluyen impuestos nacionales. Los descuentos de lunes a miércoles o de miércoles (50%) rigen hasta el 28/02/2027 según el complejo.

| Formato | General (rango por complejo) | Día de descuento (50%) | Menor / +60 |
|---|---|---|---|
| 2D | $16.400 (Patio Olmos) – $22.000 (Palermo/Caballito) | $8.200 – $11.000 | $13.200 – $17.600 |
| 3D | $21.400 – $29.200 | $10.700 – $14.600 | — |
| XD 2D | $20.200 – $24.000 | $10.100 – $12.000 | — |
| XD 3D | $26.000 – $30.800 | $13.000 – $15.400 | — |
| D-BOX | $24.600 – $31.200 | $12.300 – $15.600 | — |
| 4D | $28.800 – $31.400 | $14.400 – $15.700 | — |
| Premier (Unicenter, DOT) | $38.200 | $19.100 | — |
| Comfort (Mendoza) | 2D $21.800 / 3D $27.200 | $10.900 / $13.600 | — |

- Valores CABA de referencia: Caballito 2D $22.000, 3D $29.000; Puerto Madero 2D $21.800 (jueves a domingo web $15.300).
- El ticket recreado de Moreno usaba `$22800,00`, un poco por encima de la lista (Moreno 2D $20.400); puede incluir cargo de servicio.
- Las entradas por canje o membresía salen en `$00.00` (ej. Caballito "cine fan").
- El formato del precio varía. Caballito imprime `$00.00-Lect`, con punto decimal y sin separador de miles. El ticket de Hoyts imprime `$22800,00-Mercado pago`, con coma decimal. Por lo tanto, Cinemark usa `$NNNNN.NN` y la ex-Hoyts `$NNNNN,NN`.

## 7. Medios de pago y promos (sufijo de la línea de precio: `$precio-<medio>`)

- **Vistos en tickets:**
  - `Lect`: aparece con precio $0 y tarifa "cine fan". Probablemente sea "Lectura" de un QR o credencial de canje (entrada de membresía o código precomprado). *No confirmado.*
  - `Mercado pago`.
- **Plausibles por las promos vigentes** ([cinemark.com.ar/promociones](https://www.cinemark.com.ar/promociones)):
  - Medios: `Tarjeta`, `Efectivo`, `Debito`, `Credito`, `Mercado pago`, `Personal Pay`, `Cencopay`, `Naranja X`, `BBVA`, `AMEX`, `Web`, `Pase Libre` / `Cortesia`.
  - Tarifas que suelen ir en la línea grande: Club La Nación, Clarín 365, Club Fan / Club Plus / Club Black (antes "Cine Fan"), Pase Cultural, Club El Tribuno, Club Río Negro, Club Los Andes, La Capital, Club La Voz, Promo 3x2 / 4x2, 50% OFF miércoles o lunes a miércoles.
- **Promos vigentes:**
  - 2x1 con Mercado Pago (lunes y martes, 2D/3D, con dinero en cuenta).
  - 2x1 con BBVA, Personal Pay, Cencopay, Naranja X, Club La Nación y Clarín 365.
  - 50% con AMEX y con Pase Cultural.
  - 50% en entradas los miércoles en todos los complejos, o de lunes a miércoles en varios.

## 8. Versiones de idioma y formato tras el título

- **Vistos:**
  - `MARTY SUPREMO SUB`: idioma solo; el 2D está implícito.
  - `AMANECER EN LA COSECHA CAS 2D`: idioma + formato.
- **Idioma:** `SUB` (subtitulada) y `CAS` (castellano/doblada). Es probable que también aparezcan `DOB` o `ESP` en algunos sistemas, pero Cinemark usa "Castellano". Las películas nacionales suelen no llevar sufijo.
- **Formato:** `2D`, `3D`, `XD`, `XD 3D`, `DBOX`, `4D`, `PREM`/`PREMIER`, `COMF`/`COMFORT`. Cuando no se indica, se asume 2D.
- **Orden típico:** `TÍTULO [IDIOMA] [FORMATO]`, en mayúsculas sin tildes y truncado o partido en 2 líneas si es largo.

## 9. Otras observaciones del layout

- **Encabezado:**
  - `TALON ESPECTADOR`, luego el nombre del complejo en tipografía chica.
  - Bloque invertido `SALA N`.
  - Título, `DD/MM/AAAA HH:MM`.
  - Bloque invertido `FILA:XX BUT:YY` o `FILA.06 BUT:07`. Cinemark usa fila numérica (06) y ex-Hoyts fila con letra (J).
- **Parte inferior:** precio-medio, línea de corte, `BOC:` con el código abajo, `Trans:`, fecha/hora de venta, `UserID:`, la tarifa en grande, la dirección, `CUIT:`, `COD:INCAA` y `CE:`.
- **Diferencias de estilo de dirección:**
  - Cinemark-origen: mayúsculas mezcladas con sufijo de localidad (`AV. La Plata 96 CAB`).
  - Ex-Hoyts: `Av Victorica 1128`, sin sufijo.
  - Ex-Hoyts: `CE:600-586`, sin espacio, frente a Cinemark `CE: 600-416`.

## 10. Dudas abiertas

1. Códigos INCAA de las demás salas y de los 19 complejos sin ningún código conocido.
2. Si los ex-Hoyts siguen imprimiendo el CUIT y el CE de Hoyts General Cinema, y qué nombre de complejo imprimen tras el rebrand.
3. Cantidad de salas de Santa Fe, Patio Olmos, Nuevo Centro y Salta Alto NOA (confianza baja). Unicenter suma 14 + 2 Premium.
4. Significado exacto del dígito de función y de las 2 letras del BOC, de la segunda parte de Trans y de "Lect".
5. Alturas con discrepancias entre fuentes:
   - Temperley: 10699 vs 10669.
   - San Justo: 3990 vs 3900.
   - Neuquén: la web dice "Av. Dr. Ramón 355"; la dirección clásica del Alto Comahue es otra.
