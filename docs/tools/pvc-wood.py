"""Genera las texturas de madera continua para cielos y paneles PVC (CC0, sin fotos).

Uso: python3 -I docs/tools/pvc-wood.py public/surfaces
Las ondas usan frecuencias enteras, así que cada imagen repite sin costuras en ambos ejes.
La veta corre a lo largo del eje X (largo de la tablilla).
"""
import sys
import numpy as np
from PIL import Image

W, H = 1024, 512


def periodic(rng, x, y, terms, kx_max, ky_max, amp_decay=1.0):
    out = np.zeros_like(x)
    for _ in range(terms):
        kx = rng.integers(0, kx_max + 1)
        ky = rng.integers(0, ky_max + 1)
        if kx == 0 and ky == 0:
            continue
        a = 1.0 / (1 + (kx + ky) * amp_decay)
        out += a * np.sin(2 * np.pi * (kx * x / W + ky * y / H) + rng.uniform(0, 2 * np.pi))
    return out / max(1e-6, np.abs(out).max())


def wood(seed, light, dark, rings, warp, figure):
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:H, 0:W].astype(np.float64)
    # Deformación suave de la veta; el espaciado entre anillos varía con la posición.
    v = y + warp * periodic(rng, x, y, 24, 2, 2) + figure * periodic(rng, x, y, 40, 5, 6, 0.5)
    phase = v * rings / H + 1.8 * periodic(rng, x * 0, v, 30, 0, 9, 0.3)
    r = phase % 1.0
    strength = 0.55 + 0.45 * periodic(rng, x * 0, np.floor(phase) * H / 97.0, 20, 0, 40)
    late = strength * np.exp(-(((r - 0.62) / 0.07) ** 2)) + 0.35 * np.exp(-(((r - 0.62) / 0.22) ** 2))
    # Fibras finas: ruido por fila, modulado a lo largo de X.
    rows = rng.normal(size=H)
    fibers = rows[(v.astype(int)) % H] * (0.5 + 0.5 * periodic(rng, x, y, 16, 14, 2))
    streak = periodic(rng, x, v, 40, 3, 60, 0.05)
    tone = periodic(rng, x, y, 16, 2, 3)
    grain = rng.normal(size=(H, W)) * 0.025
    t = np.clip(0.42 * late + 0.07 * fibers + 0.1 * streak + 0.1 * tone + 0.28 + grain, 0, 1)
    rgb = np.array(light)[None, None, :] * (1 - t[..., None]) + np.array(dark)[None, None, :] * t[..., None]
    return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'public/surfaces'
    specs = {
        # Caoba rojiza como los cielos PVC de las referencias.
        'pvc-caoba': (11, (196, 112, 66), (96, 42, 22), 26, 22, 7),
        # Roble miel, más claro, para tablillas y celosías.
        'pvc-roble': (23, (222, 172, 116), (146, 94, 52), 34, 14, 5),
        # Nogal oscuro con veta marcada.
        'pvc-nogal': (37, (146, 98, 66), (60, 37, 24), 22, 26, 9),
    }
    for name, (seed, light, dark, rings, warp, figure) in specs.items():
        wood(seed, light, dark, rings, warp, figure).save(f'{out}/{name}.webp', quality=88, method=6)
        print('ok', name)
