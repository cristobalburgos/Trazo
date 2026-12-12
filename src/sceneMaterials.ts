import { EquirectangularReflectionMapping, RepeatWrapping, SRGBColorSpace, Texture, TextureLoader } from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { asset } from './asset'

export type ScannedSurface = { map: Texture; normalMap: Texture; roughnessMap: Texture }
export type PhotoMaterials = {
  gravel: ScannedSurface | null
  plaster: ScannedSurface | null
  curtain: Texture | null
  sky: Texture | null
  dispose: () => void
}

// Texturas de Poly Haven (CC0), empaquetadas localmente. Si un mapa falla,
// el visor conserva el material procedural de esa superficie.
export async function loadPhotoMaterials(): Promise<PhotoMaterials> {
  const textures = new Set<Texture>()
  const loader = new TextureLoader()
  async function surface(name: string): Promise<ScannedSurface | null> {
    const maps = await Promise.allSettled(['color', 'normal', 'rough'].map(async channel => {
      const texture = await loader.loadAsync(asset(`/materiales/${name}-${channel}.webp`))
      texture.wrapS = texture.wrapT = RepeatWrapping
      texture.anisotropy = 4
      if (channel === 'color') texture.colorSpace = SRGBColorSpace
      textures.add(texture)
      return texture
    }))
    const [color, normal, roughness] = maps
    if (color.status !== 'fulfilled' || normal.status !== 'fulfilled' || roughness.status !== 'fulfilled') return null
    return {map: color.value, normalMap: normal.value, roughnessMap: roughness.value}
  }
  const [gravel, plaster, sky, curtain] = await Promise.all([
    surface('piedra'), surface('estuco'),
    new HDRLoader().loadAsync(asset('/materiales/cielo.hdr')).then(texture => {
      texture.mapping = EquirectangularReflectionMapping
      textures.add(texture)
      return texture
    }).catch(() => null),
    loader.loadAsync(asset('/materiales/cortina.webp')).then(texture => {
      texture.colorSpace = SRGBColorSpace
      textures.add(texture)
      return texture
    }).catch(() => null),
  ])
  return {gravel, plaster, sky, curtain, dispose() { textures.forEach(texture => texture.dispose()) }}
}
