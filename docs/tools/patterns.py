"""Genera revestimientos con patrón (espiga, baldosas con junta, damero, hexágono, metro, calacatta).

Uso: python3 -I docs/tools/patterns.py public/surfaces
Las piezas se recortan de las texturas CC0 de public/surfaces (o se generan, como el calacatta) y se
colocan en un patrón periódico: cada imagen cuadrada repite sin costuras y representa los metros
indicados en `scale` dentro de src/studio/finishes.ts.
"""
import sys
import numpy as np
from PIL import Image, ImageDraw

N = 1024
SRC = sys.argv[1] if len(sys.argv) > 1 else 'public/surfaces'
rng = np.random.default_rng(7)


def load(name):
    return np.asarray(Image.open(f'{SRC}/{name}.webp').convert('RGB')).astype(np.float64)


def crop(src, w, h, rotate=False, tone=0.06):
    """Recorte aleatorio de w×h píxeles con una ligera variación de tono entre piezas."""
    if rotate:
        src = np.rot90(src)
    H, W = src.shape[:2]
    y = rng.integers(0, max(1, H - h))
    x = rng.integers(0, max(1, W - w))
    tile = src[y : y + h, x : x + w]
    if tile.shape[0] < h or tile.shape[1] < w:
        tile = np.tile(src, (h // H + 2, w // W + 2, 1))[:h, :w]
    return tile * (1 + rng.uniform(-tone, tone))


def paste(canvas, mask, tile, x0, y0):
    """Pega una pieza en el lienzo periódico (envuelve los bordes)."""
    h, w = tile.shape[:2]
    ys = (np.arange(h) + y0) % N
    xs = (np.arange(w) + x0) % N
    canvas[np.ix_(ys, xs)] = tile
    mask[np.ix_(ys, xs)] = 1


def joints(img, lines, color, width):
    """Juntas oscuras o claras dibujadas sobre el lienzo, también repetidas en los bordes."""
    pil = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(pil)
    for dx in (-N, 0, N):
        for dy in (-N, 0, N):
            for (x0, y0, x1, y1) in lines:
                d.line([(x0 + dx, y0 + dy), (x1 + dx, y1 + dy)], fill=color, width=width)
    return pil


def save(pil, name):
    pil.save(f'{SRC}/{name}.webp', quality=88, method=6)
    print('ok', name)


def herringbone(src_name, name, n=8):
    """Espiga a 90°: tablas de largo n·w (8:1, como 60 × 7,5 cm). Retícula (w, w) y (L, -L); cuadrado de lado 2L."""
    src = load(src_name)
    L = N // 2
    w = L // n
    img = np.zeros((N, N, 3))
    mask = np.zeros((N, N))
    count = np.zeros((N, N))
    lines = []
    seen = set()
    for i in range(-2 * n, 4 * n):
        for j in range(-3, 4):
            ox, oy = i * w + j * L, i * w - j * L
            if not (-L - w < ox < N + w and -L - w < oy < N + w):
                continue
            # Cada tabla una sola vez por periodo.
            key = (ox % N, oy % N)
            if key in seen:
                continue
            seen.add(key)
            paste(img, mask, crop(src, L, w), ox, oy)
            paste(img, mask, crop(src, w, L, rotate=True), ox + L, oy + w - L)
            count[np.ix_(np.arange(oy, oy + w) % N, np.arange(ox, ox + L) % N)] += 1
            count[np.ix_(np.arange(oy + w - L, oy + w) % N, np.arange(ox + L, ox + L + w) % N)] += 1
            lines += [
                (ox, oy, ox + L, oy),
                (ox, oy, ox, oy + w),
                (ox + L, oy + w - L, ox + L + w, oy + w - L),
                (ox + L, oy + w - L, ox + L, oy + w),
            ]
    assert mask.all() and (count == 1).all(), 'la espiga debe cubrir el lienzo sin solapes'
    save(joints(img, lines, (58, 40, 28), 2), name)


def grid(src_name, name, cols, rows, offset=0.0, grout=(205, 203, 198), width=3, tone=0.05, gen=None):
    """Baldosas rectangulares con junta; offset desplaza filas alternas (aparejo)."""
    src = load(src_name) if src_name else None
    tw, th = N // cols, N // rows
    img = np.zeros((N, N, 3))
    mask = np.zeros((N, N))
    lines = []
    for r in range(rows):
        shift = int(round((r % 2) * offset * tw))
        for c in range(cols + 1):
            x = c * tw + shift
            tile = gen(tw, th) if gen else crop(src, tw, th, tone=tone)
            paste(img, mask, tile, x, r * th)
            lines.append((x, r * th, x, (r + 1) * th))
        lines.append((0, r * th, N, r * th))
    save(joints(img, lines, grout, width), name)


def checker(name, size=4):
    white, dark = load('floor-marble-white'), load('floor-slate')
    dark = dark * 0.45
    t = N // size
    img = np.zeros((N, N, 3))
    mask = np.zeros((N, N))
    lines = []
    for r in range(size):
        for c in range(size):
            paste(img, mask, crop(white if (r + c) % 2 == 0 else dark, t, t, tone=0.03), c * t, r * t)
        lines += [(0, r * t, N, r * t), (r * t, 0, r * t, N)]
    save(joints(img, lines, (150, 150, 148), 2), name)


def hexagons(name, light, dark, grout, a=4, b=7):
    """Hexágonos de cara plana: rectángulo periódico de 3s·a × √3s·b (casi cuadrado, ~1 %)."""
    s = N / (3 * a)
    sy = N / (b * np.sqrt(3) * s)  # corrección vertical para cerrar el cuadrado
    pil = Image.new('RGB', (N, N), grout)
    d = ImageDraw.Draw(pil)
    hs = s * 0.955
    for col in range(-1, 2 * a + 2):
        for row in range(-1, b + 2):
            cx = col * 1.5 * s
            cy = (row + (0.5 if col % 2 else 0)) * np.sqrt(3) * s * sy
            mix = rng.uniform(0, 1)
            colr = tuple(int(light[k] * (1 - mix * 0.12) + dark[k] * mix * 0.12) for k in range(3))
            for dx in (-N, 0, N):
                for dy in (-N, 0, N):
                    pts = [
                        (cx + dx + hs * np.cos(np.pi / 3 * k), cy + dy + hs * np.sin(np.pi / 3 * k) * sy) for k in range(6)
                    ]
                    d.polygon(pts, fill=colr)
    arr = np.asarray(pil).astype(np.float64) + rng.normal(0, 3, (N, N, 1))
    save(Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)), name)


def noise(r, w, h, octaves=5, base=4):
    """Ruido fractal suave (suma de rejillas aleatorias ampliadas)."""
    out = np.zeros((h, w))
    for o in range(octaves):
        g = base * 2**o
        small = (r.random((g, max(2, int(g * w / h)))) * 255).astype(np.uint8)
        big = np.asarray(Image.fromarray(small).resize((w, h), Image.BICUBIC)).astype(np.float64) / 255 - 0.5
        out += big / 2**o
    return out


def porcelain(color, spread=10):
    """Porcelanato liso con nube suave y puntos finos, distinto en cada pieza."""

    def gen(w, h):
        r = np.random.default_rng(rng.integers(1 << 30))
        cloud = noise(r, w, h, 4, 3)
        speck = r.normal(0, 1, (h, w))
        tile = np.array(color) * (1 + rng.uniform(-0.025, 0.025))
        return tile + cloud[..., None] * spread + speck[..., None] * 2.2

    return gen


def marble(w, h, seed=None):
    """Calacatta: fondo blanco cálido con vetas grises y doradas, por losa."""
    r = np.random.default_rng(seed if seed is not None else rng.integers(1 << 30))
    y, x = np.mgrid[0:h, 0:w].astype(np.float64)
    turb = noise(r, w, h, 6, 2)
    ang = r.uniform(0.5, 1.1)
    u = (x * np.cos(ang) + y * np.sin(ang)) / max(w, h)
    # Vetas principales finas y quebradas, más una red secundaria tenue.
    main = np.abs(np.sin((u * 2.2 + turb * 1.6) * np.pi))
    second = np.abs(np.sin((u * 5.5 + noise(r, w, h, 6, 3) * 2.4) * np.pi))
    veins = np.clip((1 - main) ** 18 * 1.0 + (1 - second) ** 40 * 0.45, 0, 1)
    cloud = noise(r, w, h, 4, 2)
    base = np.array([243, 240, 234]) + cloud[..., None] * 10 - r.normal(0, 1.5, (h, w, 1))
    vein = np.array([150, 144, 136]) * 0.65 + np.array([182, 156, 116]) * 0.35
    k = veins[..., None] * 0.8
    return base * (1 - k) + vein * k


if __name__ == '__main__':
    herringbone('pvc-roble', 'pattern-herringbone-oak')
    herringbone('floor-walnut', 'pattern-herringbone-walnut')
    grid(None, 'pattern-porcelain-60', 2, 2, grout=(186, 182, 174), width=3, gen=porcelain((222, 216, 204)))
    grid(None, 'pattern-porcelain-120', 1, 2, offset=0.5, grout=(150, 150, 148), width=3, gen=porcelain((182, 182, 180), 14))
    grid(None, 'pattern-calacatta', 1, 2, offset=0.5, grout=(214, 210, 204), width=2, gen=marble)
    checker('pattern-checker-marble')
    hexagons('pattern-hex-white', (236, 236, 232), (180, 180, 176), (176, 174, 168))
    hexagons('pattern-hex-terracotta', (176, 96, 64), (120, 60, 40), (196, 182, 160))
    grid(None, 'pattern-subway-white', 8, 16, offset=0.5, grout=(196, 196, 192), width=3,
         gen=lambda w, h: np.ones((h, w, 3)) * np.array([240, 240, 236]) * rng.uniform(0.97, 1.02) + rng.normal(0, 2, (h, w, 1)))
