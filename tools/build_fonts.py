#!/usr/bin/env python3
"""
build_fonts.py — compila las fuentes bitmap ThermalA / ThermalB del ticket.

Cada punto de la impresora térmica es un cuadrado exacto en la fuente: los contornos
son rectilíneos (sin curvas), con los puntos contiguos fusionados en un solo contorno.

Fuentes de los glifos (editables a mano):
    tools/glyphs_a.txt   Font A, celda 12 x 24 puntos
    tools/glyphs_b.txt   Font B, celda  9 x 17 puntos
Los archivos tienen el ESQUELETO de 1 punto. En ThermalA se aplica al compilar el
modo "emphasized" de ESC/POS (cada punto se duplica 1 columna a la derecha), como en
el ticket real; ThermalB va tal cual (trazo de 1 punto, más liviano, como en la foto).

Salida:
    fonts/thermal-a.ttf, fonts/thermal-a.woff2
    fonts/thermal-a-bold.ttf, fonts/thermal-a-bold.woff2   (ThermalA peso 700, solo para SALA)
    fonts/thermal-b.ttf, fonts/thermal-b.woff2
    tools/specimen.png   (muestra rasterizada de los mapas de bits, para revisar)

Regenerar (fontTools y brotli NO son dependencias del proyecto; usar un venv aparte):
    python3 -m venv /tmp/fontenv && /tmp/fontenv/bin/pip install fonttools brotli pillow
    /tmp/fontenv/bin/python tools/build_fonts.py

Métrica: 1 punto = 100 unidades. UPM = alto de la celda (A: 2400, B: 1700), así que
    1 em = alto de la celda  ->  font-size = filas x 0.1411 mm  (25.4 mm / 180 dpi)
    ThermalA: font-size 3.3867 mm  -> 1 punto = 0.1411 mm, avance 12 puntos = 1.6933 mm
    ThermalB: font-size 2.3989 mm  -> 1 punto = 0.1411 mm, avance  9 puntos = 1.2700 mm
Ampliación ESC/POS (alto x h, ancho x w): font-size x h  y  transform: scaleX(w / h).
"""
import os
import sys

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
U = 100  # unidades por punto

FONTS = [
    # archivo de glifos, nombre de familia, archivo de salida, ancho celda, alto celda, filas sobre la base,
    # versal, altura x, corrimientos (dx, dy) que se suman al esqueleto, peso CSS
    #  - Regular A: "emphasized" ESC/POS -> el punto se repite 1 columna a la derecha
    #  - Bold A (solo para la franja SALA): trazo de 3 columnas x 3 filas (la versal crece
    #    a filas 0..20); en la foto las letras de SALA son mucho más gruesas y altas que el resto
    #  - B: tal cual (trazo de 1 punto)
    dict(src='glyphs_a.txt', family='ThermalA', out='thermal-a', w=12, h=24, above=20, cap=19, xh=14,
         shifts=[(0, 0), (1, 0)], weight=400, style='Regular'),
    dict(src='glyphs_a.txt', family='ThermalA', out='thermal-a-bold', w=12, h=24, above=20, cap=19, xh=14,
         shifts=[(dx, dy) for dx in (0, 1, 2) for dy in (-1, 0, 1)], weight=700, style='Bold'),
    dict(src='glyphs_b.txt', family='ThermalB', out='thermal-b', w=9, h=17, above=14, cap=14, xh=10,
         shifts=[(0, 0)], weight=400, style='Regular'),
]


def parse(path, cw, ch):
    glyphs = {}
    cur = None
    with open(path, encoding='utf-8') as f:
        for ln, raw in enumerate(f, 1):
            line = raw.rstrip('\n')
            if not line.strip() or line.startswith(';'):
                continue
            if line.startswith('=== '):
                name = line[4:].strip()
                c = ' ' if name == 'space' else name
                if len(c) != 1:
                    sys.exit(f'{path}:{ln}: nombre de glifo inválido {name!r}')
                cur = []
                glyphs[c] = cur
                continue
            parts = line.split()
            row = parts[0]
            n = 1
            if len(parts) == 2 and parts[1].startswith('x'):
                n = int(parts[1][1:])
            elif len(parts) != 1:
                sys.exit(f'{path}:{ln}: fila inválida {line!r}')
            if set(row) - set('.#'):
                sys.exit(f'{path}:{ln}: caracteres inválidos en {row!r}')
            cur.extend([row] * n)
    out = {}
    for c, rows in glyphs.items():
        if len(rows) > ch:
            sys.exit(f'{path}: glifo {c!r} tiene {len(rows)} filas (> {ch})')
        bm = [[False] * cw for _ in range(ch)]
        for r, row in enumerate(rows):
            for col, v in enumerate(row):
                if v == '#':
                    if col >= cw - 1:
                        sys.exit(f'{path}: glifo {c!r} fila {r}: columna {col} fuera de la celda')
                    bm[r][col] = True
        out[c] = bm
    return out


def embolden(bm, shifts):
    """OR del esqueleto consigo mismo corrido (dx a la derecha, dy hacia abajo).
    [(0,0),(1,0)] es el modo "emphasized" de ESC/POS. Lo que sale de la celda se recorta."""
    h, w = len(bm), len(bm[0])
    return [[any(0 <= r - dy < h and 0 <= c - dx < w and bm[r - dy][c - dx] for dx, dy in shifts)
             for c in range(w)] for r in range(h)]


def contours(bm, above):
    """Traza el contorno de la unión de los puntos (horario = relleno, convención TrueType)."""
    h, w = len(bm), len(bm[0])
    ink = lambda r, c: 0 <= r < h and 0 <= c < w and bm[r][c]
    edges = {}  # inicio -> lista de fines

    def add(a, b):
        edges.setdefault(a, []).append(b)

    for r in range(h):
        for c in range(w):
            if not bm[r][c]:
                continue
            x0, x1 = c * U, (c + 1) * U
            y1, y0 = (above - r) * U, (above - r - 1) * U
            if not ink(r - 1, c):
                add((x0, y1), (x1, y1))      # arriba, hacia la derecha
            if not ink(r, c + 1):
                add((x1, y1), (x1, y0))      # derecha, hacia abajo
            if not ink(r + 1, c):
                add((x1, y0), (x0, y0))      # abajo, hacia la izquierda
            if not ink(r, c - 1):
                add((x0, y0), (x0, y1))      # izquierda, hacia arriba
    loops = []
    while edges:
        start = next(iter(edges))
        pts = [start]
        prev_dir = None
        cur = start
        while True:
            outs = edges[cur]
            if len(outs) > 1 and prev_dir is not None:
                # vértice donde se tocan dos puntos en diagonal: girar a la derecha
                def turn(p):
                    d = (p[0] - cur[0], p[1] - cur[1])
                    cross = prev_dir[0] * d[1] - prev_dir[1] * d[0]
                    return cross  # negativo = derecha
                outs.sort(key=turn)
            nxt = outs.pop(0)
            if not outs:
                del edges[cur]
            prev_dir = (nxt[0] - cur[0], nxt[1] - cur[1])
            cur = nxt
            if cur == start:
                break
            pts.append(cur)
        # quitar puntos colineales
        simp = []
        n = len(pts)
        for i in range(n):
            a, b, c2 = pts[i - 1], pts[i], pts[(i + 1) % n]
            if (b[0] - a[0]) * (c2[1] - b[1]) - (b[1] - a[1]) * (c2[0] - b[0]) != 0:
                simp.append(b)
        loops.append(simp)
    return loops


def build(cfg):
    glyphs = parse(os.path.join(HERE, cfg['src']), cfg['w'], cfg['h'])
    adv = cfg['w'] * U
    upm = cfg['h'] * U
    asc = cfg['above'] * U
    desc = asc - upm
    order = ['.notdef']
    cmap = {}
    glyf = {}
    bitmaps = {}

    pen = TTGlyphPen(None)  # .notdef: caja hueca
    for (a, b, c, d) in [(U, 0, adv - 2 * U, cfg['cap'] * U), (2 * U, U, adv - 3 * U, (cfg['cap'] - 1) * U)]:
        pts = [(a, b), (a, d), (c, d), (c, b)] if a == U else [(a, b), (c, b), (c, d), (a, d)]
        pen.moveTo(pts[0])
        for p in pts[1:]:
            pen.lineTo(p)
        pen.closePath()
    glyf['.notdef'] = pen.glyph()

    for ch in sorted(glyphs, key=ord):
        bm = embolden(glyphs[ch], cfg['shifts'])
        bitmaps[ch] = bm
        name = 'space' if ch == ' ' else 'uni%04X' % ord(ch)
        order.append(name)
        cmap[ord(ch)] = name
        pen = TTGlyphPen(None)
        for loop in contours(bm, cfg['above']):
            pen.moveTo(loop[0])
            for p in loop[1:]:
                pen.lineTo(p)
            pen.closePath()
        glyf[name] = pen.glyph()
    # sin espacio duro distinto: U+00A0 usa el mismo glifo que el espacio
    cmap[0xA0] = 'space'

    fb = FontBuilder(upm, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyf)
    fb.setupHorizontalMetrics({g: (adv, glyf[g].xMin if hasattr(glyf[g], 'xMin') else 0) for g in order})
    fb.setupHorizontalHeader(ascent=asc, descent=desc, lineGap=0)
    fam = cfg['family']
    fb.setupNameTable({
        'familyName': fam,
        'styleName': cfg['style'],
        'uniqueFontIdentifier': fam + '-' + cfg['style'] + '-1.000',
        'fullName': fam + ' ' + cfg['style'],
        'psName': fam + '-' + cfg['style'],
        'version': 'Version 1.000',
        'copyright': 'ThermalA/ThermalB: bitmap de ticket térmico dibujado para tickets-cine.',
        'licenseDescription': 'This Font Software is licensed under the SIL Open Font License, Version 1.1.',
        'licenseInfoURL': 'https://openfontlicense.org',
    })
    fb.setupOS2(
        sTypoAscender=asc, sTypoDescender=desc, sTypoLineGap=0,
        usWinAscent=asc, usWinDescent=-desc,
        sxHeight=cfg['xh'] * U, sCapHeight=cfg['cap'] * U,
        xAvgCharWidth=adv, usWeightClass=cfg['weight'],
        fsSelection=(0x20 if cfg['weight'] >= 700 else 0x40) | 0x80,  # BOLD/REGULAR | USE_TYPO_METRICS
        achVendID='NONE',
    )
    from fontTools.ttLib.tables.O_S_2f_2 import Panose
    pan = Panose()
    for k in ('bFamilyType', 'bSerifStyle', 'bWeight', 'bProportion', 'bContrast', 'bStrokeVariation',
              'bArmStyle', 'bLetterForm', 'bMidline', 'bXHeight'):
        setattr(pan, k, 0)
    pan.bFamilyType, pan.bProportion = 2, 9  # texto, monoespaciada
    fb.font['OS/2'].panose = pan
    fb.font['OS/2'].version = 4
    fb.setupPost(isFixedPitch=1, underlinePosition=-2 * U, underlineThickness=U)
    fb.setupHead(unitsPerEm=upm, macStyle=1 if cfg['weight'] >= 700 else 0)
    from fontTools.misc.timeTools import timestampFromString
    fb.font['head'].created = fb.font['head'].modified = timestampFromString('Tue Dec  1 00:00:00 2026')
    fb.font['head'].flags |= 1 << 3  # ppem enteros

    out = os.path.join(ROOT, 'fonts', cfg['out'])
    fb.font.save(out + '.ttf')
    fb.font.flavor = 'woff2'
    fb.font.save(out + '.woff2')
    print(f"{fam} {cfg['style']}: {len(glyphs)} glifos -> {out}.ttf / .woff2")
    return bitmaps


def specimen(results):
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        return
    S = 4
    lines = [''.join(chr(c) for c in range(32, 80)), ''.join(chr(c) for c in range(80, 127)) + 'Ññ']
    W = max(len(l) for l in lines)
    imgs = []
    for cfg, bms in results:
        cw, ch = cfg['w'], cfg['h']
        im = Image.new('L', (W * cw * S + 20, len(lines) * (ch + 6) * S + 20), 255)
        d = ImageDraw.Draw(im)
        for li, l in enumerate(lines):
            for ci, c in enumerate(l):
                bm = bms.get(c)
                if not bm:
                    continue
                for r in range(ch):
                    for x in range(cw):
                        if bm[r][x]:
                            X = 10 + (ci * cw + x) * S
                            Y = 10 + (li * (ch + 6) + r) * S
                            d.rectangle([X, Y, X + S - 1, Y + S - 1], fill=0)
        imgs.append(im)
    out = Image.new('L', (max(i.width for i in imgs), sum(i.height for i in imgs)), 255)
    y = 0
    for i in imgs:
        out.paste(i, (0, y))
        y += i.height
    out.save(os.path.join(HERE, 'specimen.png'))


if __name__ == '__main__':
    res = []
    for cfg in FONTS:
        if os.path.exists(os.path.join(HERE, cfg['src'])):
            res.append((cfg, build(cfg)))
    specimen(res)
