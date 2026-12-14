import * as T from 'three'

// Misma operación sRGB que variant_pipeline.py. El detalle y el alfa se
// toman del mapa original, nunca de una variante coloreada anteriormente.
const details = new WeakMap<object, { width: number; height: number; ratio: Float64Array; alpha: Uint8Array }>()
function detail(map: T.Texture) {
  const saved = details.get(map.source)
  if (saved) return saved
  const { width, height } = map.image as HTMLImageElement
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(map.image as CanvasImageSource, 0, 0)
  const pixels = ctx.getImageData(0, 0, width, height).data
  const ratio = new Float64Array(width * height),
    alpha = new Uint8Array(ratio.length)
  for (let i = 0; i < ratio.length; i++) {
    const j = i * 4
    ratio[i] = pixels[j] * 0.2126 + pixels[j + 1] * 0.7152 + pixels[j + 2] * 0.0722
    alpha[i] = pixels[j + 3]
  }
  const sorted = ratio.slice().sort(),
    mid = sorted.length >> 1
  const median = Math.max(1, (sorted[mid] + sorted[(sorted.length - 1) >> 1]) / 2)
  for (let i = 0; i < ratio.length; i++) ratio[i] /= median
  const value = { width, height, ratio, alpha }
  details.set(map.source, value)
  return value
}
export function tint(map: T.Texture, hex: string, stitch: boolean) {
  const { ratio, alpha, width, height } = detail(map)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  const output = ctx.createImageData(width, height)
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  for (let i = 0; i < ratio.length; i++) {
    for (let j = 0; j < 3; j++) output.data[4 * i + j] = Math.floor(ratio[i] * rgb[j] * (stitch ? 0.85 : 1))
    output.data[4 * i + 3] = alpha[i]
  }
  ctx.putImageData(output, 0, 0)
  const texture = map.clone()
  texture.source = new T.TextureSource(canvas)
  texture.userData.instance = true
  texture.needsUpdate = true
  return texture
}
