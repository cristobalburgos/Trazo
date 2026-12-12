"""Texturas de tapicería y piedra para los muebles modernos (public/fixtures).

- fabric-boucle / fabric-linen: ambientCG Fabric019 y Fabric016 (CC0), color pasado a gris claro
  para teñirlo en Three con el color de cada tapiz.
- travertine: travertino generado aquí (vetas horizontales y poros), sin fuente externa.

python3 docs/tools/texturas-2026.py <carpeta ambientcg-materials-fabric> public/fixtures
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

src, out = sys.argv[1], sys.argv[2]


def save(img, name, size, q=82):
    img.resize((size, size), Image.LANCZOS).save(f"{out}/{name}.webp", quality=q, method=6)


def fabric(code, name, level):
    base = f"{src}/{code}/1K-JPG/{code}_1K-JPG_"
    g = np.asarray(Image.open(base + "Color.jpg").convert("L"), dtype=np.float32) / 255
    g = level + (g - g.mean()) * 0.9  # gris claro centrado, conserva el relieve del tejido
    save(Image.fromarray((np.clip(g, 0, 1) * 255).astype(np.uint8)).convert("RGB"), name + "-color", 512)
    save(Image.open(base + "NormalGL.jpg").convert("RGB"), name + "-normal", 512)
    save(Image.open(base + "Roughness.jpg").convert("RGB"), name + "-rough", 512)


fabric("Fabric019", "fabric-boucle", 0.86)
fabric("Fabric016", "fabric-linen", 0.84)

# Travertino: ruido por capas estirado en horizontal, vetas y poros oscuros.
rng = np.random.default_rng(7)
N = 1024


def noise(scale, stretch):
    small = rng.random((max(2, N // (scale * stretch)), max(2, N // scale))).astype(np.float32)
    return np.asarray(Image.fromarray((small * 255).astype(np.uint8)).resize((N, N), Image.BICUBIC), dtype=np.float32) / 255


def tileable(a):
    # Mezcla con su versión desplazada para que repita sin costura.
    sh = np.roll(np.roll(a, N // 2, 0), N // 2, 1)
    y, x = np.mgrid[0:N, 0:N] / N
    w = (np.sin(np.pi * x) * np.sin(np.pi * y)) ** 0.5
    return a * w + sh * (1 - w)


h = tileable(0.5 * noise(64, 1) + 0.3 * noise(16, 1) + 0.2 * noise(4, 1))
veins = tileable(noise(3, 1)[:, :1].repeat(N, 1) * 0.6 + noise(8, 1) * 0.4)
v = np.clip((veins - 0.55) * 6, 0, 1)
pores = tileable(noise(2, 1))
p = (pores > 0.93).astype(np.float32)
p = np.asarray(Image.fromarray((p * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)), dtype=np.float32) / 255
light = np.array([222, 208, 188], np.float32) / 255
dark = np.array([186, 164, 136], np.float32) / 255
t = np.clip(h * 0.7 + v * 0.5, 0, 1)[..., None]
col = light * (1 - t) + dark * t
col = col * (1 - 0.35 * p[..., None])
save(Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8)), "travertine-color", 1024)
height = h * 0.4 - p * 0.8
gy, gx = np.gradient(height)
nrm = np.dstack([-gx * 12, -gy * 12, np.ones_like(gx)])
nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
save(Image.fromarray(((nrm * 0.5 + 0.5) * 255).astype(np.uint8)), "travertine-normal", 512)
rough = 0.42 + 0.2 * h + 0.3 * p
save(Image.fromarray((np.clip(rough, 0, 1) * 255).astype(np.uint8)).convert("RGB"), "travertine-rough", 512)
