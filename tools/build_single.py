#!/usr/bin/env python3
"""Empaqueta la web en un único HTML autocontenido (CSS, JS, datos y fuentes del ticket embebidos).

Uso: python3 tools/build_single.py  ->  dist/tickets-cine.html
Sirve para abrirla en el celular o compartirla como un solo archivo.
La fuente de la interfaz (Archivo) sigue viniendo de Google Fonts; sin conexión se usa una de respaldo.
"""
import base64
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def read(rel):
    return (ROOT / rel).read_text(encoding="utf-8")


def inline_fonts(css):
    # Solo woff2 embebido; se descarta el fallback .ttf para no duplicar peso.
    def repl(m):
        data = base64.b64encode((ROOT / "fonts" / m.group(1)).read_bytes()).decode()
        return f'url("data:font/woff2;base64,{data}") format("woff2")'

    css = re.sub(r'url\("\.\./fonts/([\w-]+\.woff2)"\) format\("woff2"\),\s*url\("\.\./fonts/[\w-]+\.ttf"\) format\("truetype"\)', repl, css)
    assert "../fonts/" not in css, "quedó una fuente sin embeber"
    # Texturas del efecto térmico (design/noise-*.png), relativas a design/ticket.css.
    def png(m):
        data = base64.b64encode((ROOT / "design" / m.group(1)).read_bytes()).decode()
        return f'url("data:image/png;base64,{data}")'
    css = re.sub(r'url\("([\w-]+\.png)"\)', png, css)
    return css


def main():
    html = read("index.html")
    tag = lambda s: re.sub(r"</(script)", r"<\\/\1", s, flags=re.I)  # evita cerrar <script> antes de tiempo
    html = html.replace('<link rel="stylesheet" href="design/ticket.css">', "<style>\n" + inline_fonts(read("design/ticket.css")) + "\n</style>")
    html = html.replace('<link rel="stylesheet" href="app.css">', "<style>\n" + read("app.css") + "\n</style>")
    for src in ("data/cinemas.js", "js/generator.js", "js/sheet-layout.js", "js/pdf-export.js", "app.js"):
        html = html.replace(f'<script src="{src}"></script>', "<script>\n" + tag(read(src)) + "\n</script>")
    for leftover in ('href="design/', 'href="app.css"', 'src="data/', 'src="js/', 'src="app.js"'):
        assert leftover not in html, f"recurso sin embeber: {leftover}"
    out = ROOT / "dist" / "tickets-cine.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(html, encoding="utf-8")
    print(f"{out.relative_to(ROOT)}: {out.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
