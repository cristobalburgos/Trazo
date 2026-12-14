import * as T from 'three'
import { original, selectionFor, palette, customSize } from './originals/catalog'
import { tint } from './originals/tint'
import { turfFibers } from '../scene'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { base, catalog, type Finish } from './finishes'
import { bytesOf, checkModel, prepare, cache } from './files'
import type { Piece } from './model'
import { asset } from '../asset'

const mats = (m: T.Material | T.Material[]) => (Array.isArray(m) ? m : [m])
function release(obj: T.Object3D) {
  obj.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.geometry.dispose()
      for (const mat of mats(o.material)) {
        for (const tex of Object.values(mat))
          if (tex instanceof T.Texture) {
            tex.dispose()
            ;(tex.image as ImageBitmap)?.close?.()
          }
        mat.dispose()
      }
    }
  })
}
// Los modelos del catálogo vienen del propio sitio y llevan geometría comprimida (Meshopt).
// Los archivos del usuario siguen pasando por checkModel, sin compresión.
async function parse(data: ArrayBuffer, bundled = false) {
  if (!bundled) checkModel(data)
  const manager = new T.LoadingManager()
  manager.setURLModifier((url) => {
    if (!/^(data:|blob:)/.test(url)) throw Error('No se permiten recursos externos.')
    return url
  })
  const loader = new GLTFLoader(manager)
  if (bundled) loader.setMeshoptDecoder(MeshoptDecoder)
  const { scene, parser } = await loader.parseAsync(data, '')
  const box = new T.Box3().setFromObject(scene, true)
  const size = box.getSize(new T.Vector3()),
    center = box.getCenter(new T.Vector3())
  if (!size.toArray().every((n) => Number.isFinite(n) && n >= 0.001 && n <= 200))
    throw Error('Se requiere un objeto con tres dimensiones entre 1 mm y 200 m.')
  const slots: string[] = []
  scene.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.castShadow = true
      o.receiveShadow = true
      for (const m of mats(o.material)) {
        if (!m.name) m.name = 'Material ' + (slots.length + 1)
        if (!slots.includes(m.name)) slots.push(m.name)
      }
    }
  })
  if (!slots.length || slots.length > 128) throw Error('El modelo necesita entre 1 y 128 materiales.')
  scene.position.set(-center.x, -box.min.y, -center.z)
  scene.updateMatrixWorld(true)
  const named: string[] = parser.json.materials?.map((m: { name?: string }) => m.name) || []
  return {
    scene,
    size,
    slots: named.length && named.every((s) => s && slots.includes(s)) && named.length === slots.length ? named : slots,
  }
}
export async function importModel(files: File[]) {
  const { data, name } = await prepare(files)
  const { scene, size, slots } = await parse(data)
  if (Math.max(...size.toArray()) > 12) {
    release(scene)
    throw Error('El objeto supera 12 m. Revisa la escala en metros.')
  }
  let thumb: string | undefined
  try {
    const r = new T.WebGLRenderer({ alpha: true, antialias: true })
    r.setSize(180, 150)
    const preview = new T.Scene(),
      sun = new T.DirectionalLight(0xfff9ef, 2)
    sun.position.set(4, 7, 5)
    preview.add(scene, sun, new T.HemisphereLight(0xffffff, 0xdddfe9, 2))
    const camera = new T.PerspectiveCamera(39, 1.2, 0.0001, 200)
    const cameraCenter = new T.Vector3(0, size.y * 0.5, 0)
    camera.position.set(0.82, 0.77, 1.46).multiplyScalar(size.length()).add(cameraCenter)
    camera.lookAt(cameraCenter)
    r.render(preview, camera)
    thumb = r.domElement.toDataURL('image/webp', 0.82)
    r.dispose()
    r.forceContextLoss()
  } catch {
    /* La edición 2D sigue disponible. */
  }
  release(scene)
  return cache(data, {
    type: 'model',
    width: size.x,
    depth: size.z,
    height: size.y,
    slots: slots.map((s) => s.slice(0, 100)),
    name,
    thumb,
    bytes: data.byteLength,
  })
}

// Las vistas y el configurador pueden compartir el mismo GLB. Solo el dueño
// de la fuente libera las geometrías y las texturas originales.
const pool = new Map<string, { promise: ReturnType<typeof parse>; refs: number; timer?: number }>()
function acquire(key: string) {
  let entry = pool.get(key)
  if (!entry) {
    const promise = fetch(asset('/models/' + key + '.glb')).then(async (r) => {
      if (!r.ok) throw Error('Modelo no disponible.')
      return parse(await r.arrayBuffer(), true)
    })
    entry = { promise, refs: 0 }
    pool.set(key, entry)
    promise.catch(() => {
      if (pool.get(key)?.promise === promise) pool.delete(key)
    })
  }
  clearTimeout(entry.timer)
  entry.refs++
  return entry.promise
}
function drop(key: string, promise: ReturnType<typeof parse>) {
  const entry = pool.get(key)
  if (!entry || entry.promise !== promise || --entry.refs) return
  entry.timer = window.setTimeout(() => {
    if (entry.refs || pool.get(key) !== entry) return
    pool.delete(key)
    promise.then((v) => release(v.scene)).catch(() => {})
  }, 15000)
}

export function library() {
  const models = new Map<string, ReturnType<typeof parse>>()
  const textures = new Map<string, Promise<T.Texture>>()
  function load(key: string) {
    if (!models.has(key)) {
      if (original(key)) {
        const promise = acquire(key)
        models.set(key, promise)
        promise.catch(() => models.delete(key))
        return promise
      }
      const bundled = Object.hasOwn(catalog, key)
      const raw = bundled
        ? fetch(asset('/models/' + key + '.glb')).then((r) => {
            if (!r.ok) throw Error('Modelo no disponible.')
            return r.arrayBuffer()
          })
        : bytesOf(key)
      models.set(
        key,
        raw.then((data) => parse(data, bundled)),
      )
    }
    return models.get(key)!
  }
  function map(path: string) {
    if (!textures.has(path)) {
      const promise = path.startsWith('/')
        ? new T.TextureLoader().loadAsync(path)
        : bytesOf(path).then(async (bytes) => {
            const bitmap = await createImageBitmap(new Blob([bytes]), { imageOrientation: 'flipY' })
            const t = new T.Texture(bitmap)
            t.needsUpdate = true
            return t
          })
      textures.set(path, promise)
    }
    return textures.get(path)!
  }
  return {
    load,
    map,
    async ready() {
      await Promise.allSettled(models.values())
      await Promise.allSettled(textures.values())
    },
    dispose() {
      models.forEach((m, key) => {
        if (original(key)) drop(key, m)
        else m.then((v) => release(v.scene)).catch(() => {})
      })
      models.clear()
      textures.forEach((t) =>
        t
          .then((tex) => {
            tex.dispose()
            ;(tex.image as ImageBitmap)?.close?.()
          })
          .catch(() => {}),
      )
    },
  }
}
export type Library = ReturnType<typeof library>
type Refresh = { cache: Library; active: () => boolean; notify: () => void; warn: (message: string) => void }

function uv(mesh: T.Mesh) {
  const geo = mesh.geometry
  const pos = geo.attributes.position,
    normal = geo.attributes.normal
  if (!normal) return
  mesh.updateWorldMatrix(true, false)
  const v = new T.Vector3(),
    n = new T.Vector3()
  // Veta opcional (dirección local): la textura corre a lo largo de las tablillas o listones.
  const grain =
    mesh.userData.grain instanceof T.Vector3 ? mesh.userData.grain.clone().transformDirection(mesh.matrixWorld) : null
  const values: number[] = []
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
    n.fromBufferAttribute(normal, i).transformDirection(mesh.matrixWorld)
    const flat = Math.abs(n.y) > 0.72,
      side = Math.abs(n.x) > 0.72
    const a = flat ? v.x : side ? v.z : v.x,
      b = flat ? -v.z : v.y
    if (grain) {
      const gu = flat ? grain.x : side ? grain.z : grain.x,
        gv = flat ? -grain.z : grain.y,
        len = Math.hypot(gu, gv)
      if (len > 0.5) {
        values.push((a * gu + b * gv) / len, (b * gu - a * gv) / len)
        continue
      }
    }
    values.push(a, b)
  }
  geo.setAttribute('uv', new T.Float32BufferAttribute(values, 2))
}
function coat(m: T.Material, f: Finish, ctx: Refresh) {
  const glass = f.key === 'glass' || f.key === 'water'
  const mat = new T.MeshStandardMaterial({
    name: m.name,
    color: f.color,
    roughness: f.rough,
    metalness: f.metal,
    transparent: glass,
    opacity: glass ? 0.52 : 1,
    side: T.DoubleSide,
  })
  if (f.key === 'turf') {
    // Reuse the patio's neutral fiber pattern instead of thousands of opaque spikes.
    const fibers = turfFibers()
    fibers.repeat.setScalar(f.repeat / (0.44 * f.scale))
    fibers.rotation = (f.rotation * Math.PI) / 180
    fibers.userData.instance = true
    mat.map = fibers
    mat.color.multiplyScalar(1.35)
  }
  const def = base(f.key)
  const maps: [string, 'map' | 'roughnessMap' | 'normalMap'][] = []
  if (def?.path || !def) maps.push([def?.path || f.key, 'map'])
  if (def?.path?.startsWith(asset('/materiales/'))) {
    maps.push([def.path.replace('color', 'normal'), 'normalMap'], [def.path.replace('color', 'rough'), 'roughnessMap'])
  }
  for (const [path, channel] of maps)
    ctx.cache
      .map(path)
      .then((source) => {
        if (!ctx.active()) return
        const t = source.clone()
        t.wrapS = t.wrapT = T.RepeatWrapping
        t.repeat.setScalar(f.repeat / f.scale)
        t.rotation = (f.rotation * Math.PI) / 180
        if (channel === 'map') t.colorSpace = T.SRGBColorSpace
        t.needsUpdate = true
        t.userData.instance = true
        mat[channel] = t
        mat.needsUpdate = true
        ctx.notify()
      })
      .catch(() => ctx.active() && ctx.warn('No se pudo cargar la textura.'))
  return mat
}
export function paint(group: T.Object3D, finishes: Piece['finishes'], ctx: Refresh, slots?: string[]) {
  if (!finishes) return
  let part = 0
  group.traverse((o) => {
    if (!(o instanceof T.Mesh) || o.userData.trim) return
    const arr = mats(o.material)
    const box = o.geometry.type === 'BoxGeometry' && !slots
    const order = box ? ['side', 'side', 'top', 'bottom', 'front', 'back'] : []
    const replacements = (box ? Array(6).fill(arr[0]) : arr).map((m, i) => {
      const index = slots ? slots.indexOf(m.name) : part
      const f = finishes['part' + index] || finishes[order[i]] || finishes.all
      return f ? coat(m, f, ctx) : m
    })
    part++
    if (replacements.some((m, i) => m !== (box ? arr[0] : arr[i]))) uv(o)
    arr.forEach((m) => {
      if (!replacements.includes(m)) {
        const map = (m as T.MeshStandardMaterial).map
        if (map?.userData.instance) map.dispose()
        m.dispose()
      }
    })
    o.material = replacements.length === 1 ? replacements[0] : replacements
  })
}
export async function attach(g: T.Group, a: Piece, ctx: Refresh) {
  try {
    const { scene, size, slots } = await ctx.cache.load(a.model!)
    if (!ctx.active()) return
    const variant = selectionFor(a)
    const color = variant && palette(variant.base)[variant.finish].color
    const shared = !!variant && !Object.keys(a.finishes ?? {}).length
    const tinted = new Map<string, T.Texture>()
    function copy(m: T.Material) {
      const next = m.clone()
      if (
        variant &&
        color &&
        next instanceof T.MeshStandardMaterial &&
        next.map &&
        variant.base.targets.includes(next.name)
      ) {
        const key = next.map.uuid + ':' + next.name
        if (!tinted.has(key)) tinted.set(key, tint(next.map, color, /costura/i.test(next.name)))
        next.map = tinted.get(key)!
      }
      return next
    }
    const clone = scene.clone(true)
    clone.traverse((o) => {
      if (o instanceof T.Mesh) {
        if (shared) o.userData.originalGeometry = true
        else o.geometry = o.geometry.clone()
        o.material = Array.isArray(o.material) ? o.material.map(copy) : copy(o.material)
      }
    })
    g.position.y = a.sill ?? 0
    if (variant && !customSize(variant)) {
      const [x, y, z] = variant.base.profiles[variant.profile].scale
      g.scale.set(a.mirror ? -x : x, y, z)
    } else g.scale.set(((a.mirror ? -1 : 1) * a.width) / size.x, a.height / size.y, a.depth / size.z)
    g.add(clone)
    paint(g, a.finishes, ctx, slots)
    ctx.notify()
  } catch {
    if (ctx.active()) ctx.warn('No se pudo abrir ' + a.label + ' en 3D. Comprueba su archivo.')
  }
}
export function disposeMesh(o: T.Mesh | T.GridHelper) {
  if (o instanceof T.InstancedMesh) o.dispose()
  if (!o.userData.originalGeometry) o.geometry.dispose()
  for (const m of new Set(mats(o.material))) {
    for (const t of Object.values(m)) if (t instanceof T.Texture && t.userData.instance) t.dispose()
    m.dispose()
  }
}
