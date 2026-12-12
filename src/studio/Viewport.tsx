import { walker } from './walk'
import { natural, type Bridge, type Sky as Heaven } from './views'
import { capture } from './capture'
import { warm } from './landMeshes'
import { planting, zoneMesh, lighting } from './landMeshes'
import { ground } from './land'
const terrain = ground
import { library, paint, attach, disposeMesh } from './meshes'
import { ceilingMesh, screenMesh } from './ceilingMeshes'
import { ceilingFinish } from './ceilings'
import { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Sky } from 'three/addons/objects/Sky.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createWorld } from '../scene'
import { loadPhotoMaterials, type PhotoMaterials } from '../sceneMaterials'
import { type Item } from '../model'
import { type Piece, type Project, type Tool, type V, rooms, move, ends, floorTop } from './model'
import { bounds, type EditorProps, snapPoint } from './actions'

type Props = EditorProps & {
  bridge: { current: Bridge | null }
  tool: Tool
  put: (t: Tool, a: V, b: V) => void
  mini: boolean
  camera: string
  zoom: number
  grid: boolean
  browse?: boolean
  cutaway?: boolean
}
const legacy = (a: Piece) => ['bed', 'lamp', 'turf', 'table', 'pot', 'paver'].includes(a.kind)
export function architecture(p: Project) {
  const root = new T.Group()
  // Luces reales de los cielos; las demás empotradas solo brillan.
  const budget = { spots: 16 }
  function group(o: Piece) {
    const g = new T.Group()
    g.name = 'piece/' + o.id
    g.position.set(
      o.x,
      o.flora || o.light ? ground(p, [o.x, o.z]) + (o.sill || 0) : o.kind === 'asset' ? (o.sill ?? 0) : 0,
      -o.z,
    )
    g.rotation.y = -o.rotation
    root.add(g)
    return g
  }
  function box(
    g: T.Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    glass = false,
  ) {
    if (Math.min(w, h, d) < 0.00001) return
    const m = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshStandardMaterial({
        color,
        roughness: glass ? 0.2 : 0.8,
        transparent: glass,
        opacity: glass ? 0.4 : 1,
      }),
    )
    m.position.set(x, y, z)
    m.castShadow = !glass
    m.receiveShadow = true
    g.add(m)
    return m
  }
  for (const r of rooms(p)) {
    const path = (ring: V[]) => ring.map(([x, z]) => new T.Vector2(x, z))
    const s = new T.Shape(path(r.ring))
    s.holes = r.holes.map((h) => new T.Path(path(h)))
    const floor = new T.Mesh(
      new T.ExtrudeGeometry(s, { depth: 0.075, bevelEnabled: false }),
      new T.MeshStandardMaterial({ color: '#dfc8a8' }),
    )
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.074
    floor.receiveShadow = true
    floor.name = 'piece/' + r.id
    root.add(floor)
  }
  for (const a of p.pieces) {
    if (legacy(a) || a.hidden) continue
    const g = group(a),
      { depth: d, height: h, width: w, color: c } = a
    if (a.zone) {
      zoneMesh(a, g)
      continue
    }
    if (a.flora) {
      planting(a, g)
      continue
    }
    if (a.light) {
      lighting(a, g, true)
      continue
    }
    if (a.model) continue
    if (a.kind === 'ceiling') {
      ceilingMesh(g, a, p.night, budget)
      continue
    }
    if (a.kind === 'slats') {
      screenMesh(g, a)
      continue
    }
    if (a.kind === 'wall') {
      for (const sign of [-1, 1]) {
        const end = ends(a)[sign === 1 ? 1 : 0]
        if (
          p.pieces.some(
            (other) =>
              other.kind === 'wall' &&
              other.id !== a.id &&
              ends(other).some((pt) => Math.hypot(pt[0] - end[0], pt[1] - end[1]) < 0.001) &&
              Math.abs(Math.cos(a.rotation - other.rotation)) < 0.0001,
          )
        ) {
          box(g, sign * (w / 2 + d / 4), h / 2 - 0.00015, 0, d / 2, h - 0.0003, d - 0.0002, c)
        }
      }
      const holes = p.pieces.filter((b) => b.host === a.id).sort((a, b) => a.offset! - b.offset!)
      // Split at every jamb, then fill the solid vertical spans on each strip.
      const cuts = Array.from(
        new Set([0, w, ...holes.flatMap((o) => [o.offset! - o.width / 2, o.offset! + o.width / 2])]),
      ).sort((a, b) => a - b)
      holes.sort((a, b) => (a.sill ?? 0) - (b.sill ?? 0))
      for (let i = 1; i < cuts.length; i++) {
        const mid = (cuts[i - 1] + cuts[i]) / 2,
          width = cuts[i] - cuts[i - 1]
        let y = 0
        const fill = (top: number) => box(g, mid - w / 2, (top + y) / 2, 0, width, top - y, d, c)
        for (const o of holes) {
          if (Math.abs(mid - o.offset!) >= o.width / 2) continue
          const sill = o.sill ?? 0
          fill(sill)
          y = sill + o.height
        }
        fill(h)
      }
      if (a.patioWall && p.patio) {
        const { posts, side, role } = a.patioWall
        const pw = p.patio.geometry.pillarWidth
        if (['fondo', 'izquierdo', 'escalon', 'derecho'].includes(role)) {
          const cap = box(g, 0, h + 0.028, 0, w, 0.056, d * 1.1, c)
          if (cap) cap.userData.trim = true
          for (const f of posts) {
            if (holes.some((o) => Math.abs(o.offset! - f * w) < (o.width + pw) / 2)) continue
            const post = box(g, (f - 0.5) * w, h / 2, side * d * 0.38, Math.min(pw, w), h, d * 1.5, '#515654')
            if (post) post.userData.trim = true
          }
        }
      }
    } else if (a.host) {
      const b = a.sill ?? 0,
        win = a.kind === 'window'
      if (a.kind === 'opening') continue
      const t = Math.min(0.045, w / 5, h / 5)
      for (const s of [-1, 1]) {
        box(g, (s * (w - t)) / 2, b + h / 2, 0, t, h, d + 0.02, '#42454a')
        if (win || s > 0) box(g, 0, b + h / 2 + (s * (h - t)) / 2, 0, w, t, d + 0.02, '#42454a')
      }
      if (a.glazing) {
        box(g, 0, b + h / 2, 0, t, h, d + 0.02, '#303739')
        const pane = box(g, 0, b + h / 2, 0, w - t, h - t, 0.043, c)
        if (pane) {
          pane.material.roughness = 0.24
          pane.material.metalness = 0.38
        }
        box(g, 0, b - 0.032, 0, w + 0.13, 0.064, d + 0.14, '#dad7ce')
        if (a.glazing === 'slider') box(g, 0.046, b + h * 0.49, -d / 2 - 0.025, 0.023, 0.21, 0.03, '#dfdedb')
        if (a.glazing === 'bars')
          for (let i = 1; i < 9; i++) box(g, 0, b + (i * h) / 9, -d / 2 - 0.02, w, 0.018, 0.022, '#383d40')
        continue
      }
      if (win) box(g, 0, b + h / 2, 0, t, h, d, '#42454a')
      box(g, 0, b + h / 2, 0, w - 2 * t, h - 2 * t, 0.033, c, win)
      if (!win) box(g, w * 0.34, b + h * 0.47, 0, w * 0.13, 0.025, 0.135, '#303136')
    } else if (a.asset) {
      for (const { shape, at, size, color } of a.asset.parts) {
        const [x, y, z] = at.map((v, i) => v * [w, h, -d][i]),
          [u, v, f] = size.map((v, i) => v * [w, h, d][i])
        if (shape === 'box') box(g, x, y, z, u, v, f, color)
        else {
          const m = new T.Mesh(
            shape === 'sphere' ? new T.SphereGeometry(0.5) : new T.CylinderGeometry(0.5, 0.5, 1, 24),
            new T.MeshStandardMaterial({ color }),
          )
          m.scale.set(u, v, f)
          m.position.set(x, y, z)
          m.castShadow = true
          g.add(m)
        }
      }
    } else box(g, 0, a.kind === 'floor' ? floorTop(p, a) - h / 2 : (a.sill ?? 0) + h / 2, 0, w, h, d, c)
  }
  return root
}
function mount(host: HTMLDivElement, read: () => Props, fail: () => void) {
  const cache = library()
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false })
  const canvas = renderer.domElement
  host.append(canvas)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(49, 1, 0.025, 3000)
  const controls = new OrbitControls(camera, canvas)
  controls.maxPolarAngle = Math.PI * 0.495
  controls.minDistance = 0.3
  // La rueda acerca hacia el cursor: acercarse al techo sube el centro de giro y deja mirar hacia arriba.
  controls.zoomToCursor = true
  // Botón central (rueda presionada) o derecho desplazan; la rueda sigue acercando.
  controls.mouseButtons = { LEFT: T.MOUSE.ROTATE, MIDDLE: T.MOUSE.PAN, RIGHT: T.MOUSE.PAN }
  // Evita el desplazamiento automático del navegador al presionar la rueda (Windows).
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 1) e.preventDefault()
  })
  // Órbita libre hacia abajo para mirar techos y cielos, sin que la cámara atraviese el suelo.
  let free = false
  function floorGuard() {
    if (free) return
    const c = camera.position,
      t = controls.target,
      d = c.distanceTo(t)
    if (!d) return
    const floor = Math.max(0, terrain(read().p, [c.x, -c.z])) + 0.15
    controls.maxPolarAngle = Math.min(
      Math.PI * 0.97,
      Math.max(Math.PI * 0.495, Math.acos(T.MathUtils.clamp((floor - t.y) / d, -1, 1))),
    )
  }
  let frame = 0,
    disposed = false,
    photos: PhotoMaterials | null = null,
    cleanup: () => void = () => {},
    outline: T.BoxHelper | undefined
  let cutaways = () => {}
  let rendering = false
  // Entornos generados en local: cielo físico (según el sol) y estudio neutro.
  const pmrem = new T.PMREMGenerator(renderer)
  let generated: { key: string; texture: T.Texture } | undefined
  const sunward = (sky: Heaven, patio: boolean) => {
    const az = (sky.azimuth * Math.PI) / 180,
      alt = (sky.altitude * Math.PI) / 180
    return new T.Vector3(
      Math.cos(alt) * Math.sin(az),
      Math.sin(alt),
      Math.cos(alt) * Math.cos(az) * (patio ? 1 : -1),
    )
  }
  function environment(sky: Heaven, patio: boolean): T.Texture | null {
    const kind = sky.hdri ?? 'foto'
    if (kind === 'foto') return photos?.sky ?? null
    const key = kind === 'estudio' ? kind : `${kind}/${sky.azimuth}/${sky.altitude}/${patio}`
    if (generated?.key === key) return generated.texture
    generated?.texture.dispose()
    let texture: T.Texture
    if (kind === 'estudio') {
      const room = new RoomEnvironment()
      texture = pmrem.fromScene(room, 0.04).texture
      room.dispose()
    } else {
      const dome = new Sky(),
        u = dome.material.uniforms
      u.turbidity.value = 3
      u.rayleigh.value = 1.2
      u.cloudCoverage.value = 0
      u.sunPosition.value.copy(sunward(sky, patio))
      const holder = new T.Scene()
      holder.add(dome)
      texture = pmrem.fromScene(holder).texture
      dome.geometry.dispose()
      dome.material.dispose()
    }
    generated = { key, texture }
    return texture
  }
  const render = () => {
    if (!frame && !disposed)
      frame = requestAnimationFrame(() => {
        frame = 0
        try {
          cutaways()
          renderer.render(scene, camera)
        } catch {
          fail()
        }
      })
  }
  const tour = walker(camera, controls.target, canvas, () => read().p, render)
  const walking = () => read().camera === 'walk' && !read().mini
  const snapshot = () => {
    const v = camera.position,
      t = controls.target
    return { x: v.x, y: v.y, z: -v.z, tx: t.x, ty: t.y, tz: -t.z, fov: camera.fov, zoom: read().zoom }
  }
  const bridge: Bridge = {
    step: tour.step,
    read: snapshot,
    async photo(width, jpg, ao) {
      if (read().mini) throw Error('Abre la vista 3D para renderizar.')
      await waiting
      await cache.ready()
      if (disposed) throw Error('El proyecto ha cambiado.')
      // Las imágenes salen con los muros completos: ocultarlos es solo una ayuda para editar.
      rendering = true
      try {
        cutaways()
        return await capture(renderer, scene, camera, width, jpg, ao)
      } finally {
        rendering = false
        cutaways()
        render()
      }
    },
  }
  read().bridge.current = bridge
  controls.addEventListener('change', render)
  controls.addEventListener('start', floorGuard)
  controls.addEventListener('change', floorGuard)
  const resize = () => {
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(1.55, devicePixelRatio))
    renderer.setSize(w, h)
    camera.aspect = w / h
    camera.zoom = (read().mini ? 1 : read().zoom) * Math.min(1, camera.aspect * 1.03)
    camera.updateProjectionMatrix()
    render()
  }
  const obs = new ResizeObserver(resize)
  obs.observe(host)
  function focus() {
    const { p, camera: key, mini } = read(),
      b = bounds(p),
      r = Math.max(b.w, b.d) * 0.91
    const at = (x: number, y: number, z: number) => controls.target.set(x, y, z)
    at(b.x, 0.5, -b.z)
    camera.fov = 48
    const s = p.shots?.find((a) => a.id === key)
    controls.enabled = !walking()
    free = !!s || walking()
    controls.maxPolarAngle = free ? Math.PI * 0.999 : Math.PI * 0.495
    tour.enable(false)
    if (!mini && s) {
      camera.position.set(s.x, s.y, -s.z)
      at(s.tx, s.ty, -s.tz)
      camera.fov = s.fov
    } else if (walking()) {
      const sky = p.sky ?? natural
      camera.fov = sky.fov
      camera.position.set(p.patio ? 4 : b.x, sky.eye, p.patio ? -0.35 : -b.z + b.d * 0.26)
      at(camera.position.x, sky.eye - 0.11, camera.position.z - 1.4)
    } else if (p.patio && (key === 'door' || mini)) {
      camera.fov = mini ? 64 : 69
      camera.position.set(4, mini ? 2.6 : 1.6, -0.15)
      at(3.95, mini ? 0.2 : 1, -4.3)
    } else if (key === 'above') camera.position.set(b.x, r * 1.65, -b.z + 0.01)
    else if (p.patio) {
      camera.position.set(1.8, 9.1, -11.3)
      at(3.95, 0.65, -2.75)
    } else camera.position.set(b.x + r * 0.8, r * 1.18 + 1, -b.z + r * 1.12)
    camera.updateProjectionMatrix()
    if (walking()) tour.enable(true)
    else controls.update()
    render()
  }
  const more: T.BoxHelper[] = []
  function unmark() {
    for (const o of more) {
      o.removeFromParent()
      o.material.dispose()
      o.geometry.dispose()
    }
    more.length = 0
  }
  function mark() {
    unmark()
    for (const id of read().selected) {
      if (id === read().id) continue
      const o = scene.getObjectByName('piece/' + id)
      if (!o || o.children.length === 0) continue
      const line = new T.BoxHelper(o, 0x2173ff)
      line.material.depthTest = false
      line.renderOrder = 20
      scene.add(line)
      more.push(line)
    }
    if (outline) {
      outline.removeFromParent()
      outline.geometry.dispose()
      outline.material.dispose()
      outline = undefined
    }
    const obj = scene.getObjectByName('piece/' + read().id)
    if (obj && !(obj instanceof T.Group && !obj.children.length)) {
      outline = new T.BoxHelper(obj, 0x2173ff)
      outline.material.depthTest = false
      outline.renderOrder = 20
      scene.add(outline)
    }
    render()
  }
  function build() {
    cleanup()
    const { p, grid } = read()
    const sky = p.sky ?? natural
    const root = architecture(p)
    scene.add(root)
    const bounds2 = bounds(p)
    const walls = p.pieces
      .filter((w) => w.kind === 'wall')
      .map((w) => ({
        w,
        objs: [w, ...p.pieces.filter((o) => o.host === w.id)].map((q) => root.getObjectByName('piece/' + q.id)!),
      }))
    const ceilings = p.pieces
      .filter((o) => o.kind === 'ceiling')
      .map((o) => ({ top: (o.sill ?? 0) + o.height, obj: root.getObjectByName('piece/' + o.id) }))
      .filter((c): c is { top: number; obj: T.Object3D } => !!c.obj)
    cutaways = () => {
      const interior = !p.patio && (read().camera === 'interior' || (read().mini && p.pieces.some((o) => o.model)))
      // Muros automáticos: al girar, los muros entre la cámara y el centro bajan a un zócalo para ver dentro.
      const auto = interior || (!!read().cutaway && !read().mini && !walking() && !rendering)
      for (const { w, objs } of walls) {
        const distance = (x: number, z: number) =>
          (x - w.x) * Math.sin(w.rotation) + (z - w.z) * Math.cos(w.rotation)
        const between = distance(camera.position.x, -camera.position.z) * distance(bounds2.x, bounds2.z) < 0
        const low = auto && between
        const [own, ...hosted] = objs
        if (own) {
          own.visible = true
          own.scale.y = low ? Math.min(1, 0.12 / Math.max(w.height, 0.01)) : 1
        }
        for (const obj of hosted) if (obj) obj.visible = !low
      }
      if (outline) outline.update()
      for (const o of more) o.update()
      // En vista Interior los techos que quedan bajo la cámara se ocultan para ver el recinto.
      for (const c of ceilings) c.obj.visible = !(interior && camera.position.y > c.top)
    }
    const ctx = { cache, active: () => !disposed && root.parent === scene, notify: mark, warn: read().warn }
    for (const item of p.pieces) {
      const obj = root.getObjectByName('piece/' + item.id)
      if (!obj) continue
      if (item.model) void attach(obj as T.Group, item, ctx)
      else paint(obj, item.finishes ?? (item.kind === 'ceiling' ? { all: ceilingFinish() } : undefined), ctx)
    }
    for (const [key, f] of Object.entries(p.floors)) {
      const floor = root.getObjectByName('piece/' + key)
      if (floor) paint(floor, { all: f }, ctx)
    }
    let clear = () => {}
    if (p.patio) {
      clear = createWorld(
        scene,
        {
          ...p.patio,
          editableWalls: true,
          geometry: {
            ...p.patio.geometry,
            backWallHeight:
              p.pieces.find((o) => o.patioWall?.role === 'fondo')?.height ?? p.patio.geometry.backWallHeight,
            houseHeight:
              p.pieces.find((o) => o.patioWall?.role === 'fachada')?.height ?? p.patio.geometry.houseHeight,
          },
          compact: read().mini,
          items: p.pieces.filter(legacy) as Item[],
          originalFloor: false,
          before: false,
          night: p.night,
          lampType: 'Solar bidireccional',
          lights: true,
          pebbles: true,
          warmWalls: false,
          whitePillars: false,
        },
        read().mini ? null : photos,
      )
    } else {
      scene.environment = photos?.sky ?? null
      scene.environmentIntensity = p.night ? 0.08 : 0.45
      scene.background = new T.Color(p.night ? '#263345' : '#e7ecf1')
      const sun = new T.DirectionalLight(0xffedd8, p.night ? 0.7 : 2.15),
        b = bounds(p)
      sun.position.set(b.x + 6, 12, -b.z + 5)
      sun.target.position.set(b.x, 0, -b.z)
      sun.castShadow = true
      sun.shadow.mapSize.set(1024, 1024)
      sun.shadow.normalBias = 0.018
      Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 })
      sun.shadow.camera.updateProjectionMatrix()
      root.add(sun, sun.target, new T.HemisphereLight(0xf4f8ff, 0xeae5db, p.night ? 0.6 : 1.95))
      if (grid) {
        const helper = new T.GridHelper(100, 100, 0x9aa3ae, 0xc6cdd6)
        helper.position.y = -0.09
        root.add(helper)
      }
    }
    for (const a of p.pieces) {
      const l = a.light
      if (a.kind === 'lamp' && l)
        scene.getObjectByName('piece/' + a.id)?.traverse((o) => {
          if (o instanceof T.SpotLight) {
            o.color.copy(warm(l.kelvin))
            o.intensity = l.on ? l.power / 7 : 0
          }
        })
    }
    // Cielo elegido en Renderizar; el patio conserva su propio HDRI si se elige el fotográfico.
    const kind = sky.hdri ?? 'foto',
      env = read().mini && p.patio ? null : environment(sky, !!p.patio)
    if (!p.patio || kind !== 'foto') {
      // El cielo físico sale muy brillante del shader; se compensa para igualarlo al HDRI.
      const look = { foto: [1.35, 1, 0.04], fisico: [0.3, 0.16, 0], estudio: [1, 1, 0] }[kind]
      scene.environment = env
      scene.environmentIntensity *= look[1]
      scene.backgroundIntensity = look[0]
      scene.backgroundBlurriness = look[2]
      if (!p.night && env && kind !== 'estudio' && (sky.backdrop ?? true)) scene.background = env
    }
    if (!p.night && (kind === 'estudio' || sky.backdrop === false) && scene.background instanceof T.Texture)
      scene.background = new T.Color(p.patio ? '#d1dbe0' : '#e7ecf1')
    renderer.toneMappingExposure = sky.exposure
    renderer.toneMapping =
      sky.tone === 'Neutral'
        ? T.NeutralToneMapping
        : sky.tone === 'AgX'
          ? T.AgXToneMapping
          : T.ACESFilmicToneMapping
    scene.environmentIntensity *= sky.hdr ? sky.ambient : 0
    if (!sky.hdr && scene.background instanceof T.Texture) scene.background = new T.Color('#d3dfeb')
    scene.traverse((o) => {
      if (o instanceof T.HemisphereLight) o.intensity *= sky.ambient
      if (o instanceof T.DirectionalLight) {
        o.position.copy(o.target.position).add(sunward(sky, !!p.patio).multiplyScalar(15))
        o.color.copy(warm(sky.kelvin))
        o.intensity *= sky.sun
        o.castShadow = sky.shadows
        o.shadow.radius = 3
      }
      if (o instanceof T.PointLight || o instanceof T.SpotLight) o.intensity *= sky.lamps
    })
    if (walking()) {
      camera.fov = sky.fov
      camera.updateProjectionMatrix()
      tour.update()
    }
    cleanup = () => {
      clear()
      scene.remove(root)
      root.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.GridHelper) {
          disposeMesh(o)
        }
        if (o instanceof T.DirectionalLight) o.shadow.dispose()
      })
    }
    mark()
  }
  let drag: { a: Piece; obj: T.Object3D; start: V; old: T.Vector3; x: number; y: number; next?: Piece } | undefined
  const ray = new T.Raycaster(),
    ground = new T.Plane(new T.Vector3(0, 1, 0), 0)
  function hit(e: PointerEvent | DragEvent): V {
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2((2 * (e.clientX - r.left)) / r.width - 1, 1 - (2 * (e.clientY - r.top)) / r.height),
      camera,
    )
    const v = ray.ray.intersectPlane(ground, new T.Vector3())
    return v ? [v.x, -v.z] : [0, 0]
  }
  function down(e: PointerEvent) {
    if (read().mini || e.button !== 0) return
    const start = hit(e)
    const { tool, put, step, p } = read()
    if (tool.startsWith('zona:')) return
    if (tool.startsWith('model:') || tool.startsWith('new:') || /^(flora|luz):/.test(tool)) {
      e.stopImmediatePropagation()
      const location = snapPoint(p, start, step)
      put(tool, location, location)
      return
    }
    // Solo navegar: el clic queda para OrbitControls, sin seleccionar ni arrastrar.
    if (read().browse) return
    let o: T.Object3D | null =
      ray.intersectObjects(scene.children, true).find((i) => {
        if (!(i.object instanceof T.Mesh)) return false
        let parent: T.Object3D | null = i.object
        while (parent) {
          if (!parent.visible) return false
          parent = parent.parent
        }
        return true
      })?.object ?? null
    while (o && !o.name.startsWith('piece/')) o = o.parent
    const id = o?.name.slice(6) || ''
    read().select(id, e.shiftKey || e.ctrlKey || e.metaKey)
    const a = read().p.pieces.find((item) => item.id === id)
    if (!a || !o || a.locked || e.shiftKey || e.ctrlKey || e.metaKey) return
    canvas.setPointerCapture(e.pointerId)
    controls.enabled = false
    drag = { a, obj: o, old: o.position.clone(), start, x: e.clientX, y: e.clientY }
  }
  function motion(e: PointerEvent) {
    if (!drag || Math.hypot(drag.x - e.clientX, drag.y - e.clientY) < 4) return
    const { obj, a, start } = drag,
      [x, z] = hit(e)
    const next = move(read().p, a, snapPoint(read().p, [a.x + x - start[0], a.z + z - start[1]], read().step))
    drag.next = next
    obj.position.set(next.x, drag.old.y, legacy(a) ? next.z : -next.z)
    peers(next.x - a.x, next.z - a.z)
    outline?.update()
    render()
  }
  function peers(dx: number, dz: number) {
    for (const m of read().p.pieces) {
      if (
        m.id === drag?.a.id ||
        (m.host !== drag?.a.id && (!read().selected.includes(m.id) || m.kind !== 'asset'))
      )
        continue
      const peer = scene.getObjectByName('piece/' + m.id)
      if (peer) peer.position.set(m.x + dx, peer.position.y, -m.z - dz)
    }
    more.forEach((o) => o.update())
  }
  function up(e: PointerEvent) {
    if (!drag) return
    controls.enabled = true
    drag.obj.position.copy(drag.old)
    peers(0, 0)
    outline?.update()
    render()
    if (drag.next && e.type === 'pointerup') read().edit(drag.next)
    drag = undefined
  }
  canvas.addEventListener('dragover', (e) => e.preventDefault())
  canvas.addEventListener('drop', (e) => {
    e.preventDefault()
    const t = e.dataTransfer?.getData('trazo') as Tool
    if (!t || read().mini) return
    if (!t.startsWith('model:') && !t.startsWith('new:')) {
      read().warn('Dibuja los elementos de construcción en el plano 2D.')
      return
    }
    const pt = snapPoint(read().p, hit(e), read().step)
    read().put(t, pt, pt)
  })
  canvas.addEventListener('pointerdown', down, true)
  canvas.addEventListener('pointermove', motion)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('webglcontextlost', fail)
  let waiting: Promise<void> | undefined
  function load() {
    if (waiting || read().mini) return
    waiting = loadPhotoMaterials()
      .then((v) => {
        if (disposed) v.dispose()
        else {
          photos = v
          build()
        }
      })
      .catch(fail)
  }
  resize()
  return {
    build,
    focus,
    mark,
    load,
    redraw: render,
    zoom: () => {
      resize()
    },
    dispose() {
      disposed = true
      if (read().bridge.current === bridge) read().bridge.current = null
      tour.dispose()
      unmark()
      obs.disconnect()
      cancelAnimationFrame(frame)
      controls.dispose()
      cleanup()
      outline?.geometry.dispose()
      outline?.material.dispose()
      photos?.dispose()
      generated?.texture.dispose()
      pmrem.dispose()
      cache.dispose()
      renderer.dispose()
      canvas.remove()
    },
  }
}
export default function Viewport(props: Props) {
  const host = useRef<HTMLDivElement>(null),
    latest = useRef(props),
    api = useRef<ReturnType<typeof mount> | null>(null)
  latest.current = props
  const [error, setError] = useState(false)
  useEffect(() => {
    try {
      api.current = mount(
        host.current!,
        () => latest.current,
        () => setError(true),
      )
    } catch {
      setError(true)
    }
    return () => {
      api.current?.dispose()
      api.current = null
    }
  }, [props.p.id])
  useEffect(() => {
    try {
      api.current?.load()
      api.current?.build()
    } catch {
      setError(true)
    }
  }, [props.p, props.grid, props.mini])
  useEffect(() => api.current?.mark(), [props.id, props.selected.join()])
  useEffect(() => api.current?.redraw(), [props.cutaway])
  const shot = props.p.shots?.find((s) => s.id === props.camera)
  useEffect(() => api.current?.focus(), [props.p.id, props.reset, props.camera, props.mini, shot])
  useEffect(() => api.current?.zoom(), [props.zoom, props.mini, props.p.id])
  return (
    <div className={'viewport' + (props.browse ? ' browse' : '')} ref={host}>
      {error && <p>3D no disponible. Activa WebGL 2 o continúa en el plano 2D.</p>}
    </div>
  )
}
