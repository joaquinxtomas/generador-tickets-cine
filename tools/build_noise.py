#!/usr/bin/env python3
"""Genera las texturas de "motas" del efecto térmico (design/noise-*.png).

Antes eran SVG con feTurbulence, pero Safari/iOS no aplica ese filtro al imprimir y el
<rect> del SVG salía negro, tapando el ticket. Un PNG se imprime igual en todos lados.

Cada PNG es blanco con transparencia (motas = puntos sin tinta) y repite sin costura.
Uso: python3 tools/build_noise.py   (requiere Pillow)
"""
import random
from pathlib import Path
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "design"


def tileable_noise(size, cell, seed):
    """Ruido suave que repite sin costura: grilla aleatoria envuelta y escalada."""
    rnd = random.Random(seed)
    n = max(2, size // cell)
    small = Image.new("L", (n, n))
    small.putdata([rnd.randrange(256) for _ in range(n * n)])
    big = Image.new("L", (n * 3, n * 3))
    for i in range(3):
        for j in range(3):
            big.paste(small, (i * n, j * n))
    big = big.resize((size * 3, size * 3), Image.BICUBIC)
    return big.crop((size, size, size * 2, size * 2))


def specks(size, octaves, threshold, gain, seed):
    """Suma de octavas -> alfa = (ruido - umbral) * ganancia, como el feColorMatrix original."""
    acc = [0.0] * (size * size)
    total = 0.0
    for k, (cell, weight) in enumerate(octaves):
        data = tileable_noise(size, cell, seed + k).getdata()
        for i, v in enumerate(data):
            acc[i] += weight * v / 255
        total += weight
    alpha = [max(0, min(255, int(((a / total) - threshold) * gain * 255))) for a in acc]
    img = Image.new("LA", (size, size), (255, 0))
    img.putdata([(255, a) for a in alpha])
    return img


def main():
    # Motas finas: tile de 9 mm (160 px ≈ 450 ppp), puntos del tamaño de un punto térmico.
    fine = specks(160, [(1, 1.0), (3, 0.25)], threshold=0.71, gain=12.0, seed=7)
    # Motas gruesas y espaciadas: tile de 14 mm.
    coarse = specks(220, [(2, 1.0), (6, 0.3)], threshold=0.79, gain=12.0, seed=19)
    for name, img in (("noise-fine.png", fine), ("noise-coarse.png", coarse)):
        path = OUT / name
        img.save(path, optimize=True)
        print(f"{path.relative_to(OUT.parent)}: {path.stat().st_size} B")


if __name__ == "__main__":
    main()
