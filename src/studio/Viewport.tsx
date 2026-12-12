import { walker } from './walk'
import { natural, type Bridge, type Sky as Heaven } from './views'
import { capture } from './capture'
import { warm } from './landMeshes'
import { planting, zoneMesh, lighting } from './landMeshes'
import { ground, isSurface, baseY } from './land'
import { library, paint, attach, disposeMesh } from './meshes'
import { ceilingMesh, screenMesh } from './ceilingMeshes'
import { stairMesh } from './stairMeshes'
import { fixtureMesh, onFixtureTexture } from './fixtureMeshes'
import { ceilingFinish } from './ceilings'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import * as T from 'three'
import { Copy, EyeOff, FlipHorizontal2, Lock, LockOpen, Replace, RotateCwSquare, Trash2 } from 'lucide-react'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createRig, clearances, type Clearance } from './gizmo'
import { Sky } from 'three/addons/objects/Sky.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createWorld } from '../scene'
import { loadPhotoMaterials, type PhotoMaterials } from '../sceneMaterials'
import { type Item } from '../model'
import { type Piece, type Project, type Tool, type V, rooms, move, ends, floorTop, fmt, angle, corners } from './model'
import { levelsOf, multi, onLevel, scoped, elevationOf, storey } from './levels'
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
  tools?: ObjectTools
  // Planta activa: en 3D se ven las plantas hasta esta; las de arriba se ocultan.
  level?: string
}
export type ObjectTools = {
  turn: () => void
  duplicate: () => void
  mirror: () => void
  replace: () => void
  hide: () => void
  lock: () => void
  erase: () => void
}
const legacy = (a: Piece) => ['bed', 'lamp', 'turf', 'table', 'pot', 'paver'].includes(a.kind)
// Piezas con altura editable (campo Elevación del inspector): la flecha vertical del gizmo la cambia.
export const lifts = (a: Piece) =>
  !!(a.zone || a.flora || a.light || a.host || ['beam', 'floor', 'asset', 'ceiling', 'slats'].includes(a.kind))
export const turns = (a: Piece) => !a.host && !a.zone && a.light?.type !== 'wall'
const wrap = (r: number) => Math.atan2(Math.sin(r), Math.cos(r))
const degrees = (r: number) => Math.round((((r * 180) / Math.PI) % 360) + 360) % 360
// Edificio completo: cada planta en su grupo `level/<id>`, apilada a su altura, con su losa.
export function architecture(p: Project) {
  // Luces reales de los cielos; las demás empotradas solo brillan.
  const budget = { spots: 16 }
  if (!multi(p)) return storeyMesh(p, budget)
  const root = new T.Group()
  const all = levelsOf(p)
  for (const [i, l] of all.entries()) {
    const below = i ? onLevel(p, all[i - 1].id).pieces.filter((a) => a.kind === 'stair' && !a.hidden) : []
    const g = storeyMesh(onLevel(p, l.id), budget, i ? l.slab : 0, below.map(corners))
    g.name = 'level/' + l.id
    g.position.y = l.elevation
    root.add(g)
  }
  return root
}
const inside = ([x, y]: V, ring: V[]) => {
  let c = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i],
      [xj, yj] = ring[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}
function storeyMesh(p: Project, budget: { spots: number }, slab = 0, openings: V[][] = []) {
  const root = new T.Group()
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
    // En plantas altas el piso es la losa (forjado), con el hueco de las escaleras que suben desde abajo.
    const stairs = openings.filter((o) => o.every((pt) => inside(pt, r.ring)))
    s.holes = [...r.holes, ...stairs].map((h) => new T.Path(path(h)))
    const thick = slab || 0.075
    const floor = new T.Mesh(
      new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }),
      new T.MeshStandardMaterial({ color: '#dfc8a8' }),
    )
    floor.rotation.x = -Math.PI / 2
    floor.position.y = 0.001 - thick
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
    if (a.furniture) {
      fixtureMesh(g, a)
      continue
    }
    if (a.model) continue
    if (a.kind === 'ceiling') {
      ceilingMesh(g, a, p.night, budget)
      continue
    }
    if (a.kind === 'stair') {
      stairMesh(g, a)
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
  // Gizmo de objetos: anillo de giro sobre el piso, flecha de altura y cotas a los muros.
  const rig = createRig(scene)
  let spin:
    | { a: Piece; obj: T.Object3D; quat: T.Quaternion; start: number; last: number; turn: number; delta: number }
    | undefined
  let raise: { a: Piece; obj: T.Object3D; y0: number; start: number; plane: T.Plane; sill: number } | undefined
  let shown: Clearance[] = []
  const readout = document.createElement('div')
  readout.className = 'gizmo-readout'
  readout.hidden = true
  const marks = document.createElement('div')
  marks.className = 'gizmo-marks'
  host.append(readout, marks)
  let pointer = { x: 0, y: 0 }
  // La rueda acerca hacia el cursor: acercarse al techo sube el centro de giro y deja mirar hacia arriba.
  controls.zoomToCursor = true
  // Botón central (rueda presionada) o derecho desplazan; la rueda sigue acercando.
  controls.mouseButtons = { LEFT: T.MOUSE.ROTATE, MIDDLE: T.MOUSE.PAN, RIGHT: T.MOUSE.PAN }
  // Evita el desplazamiento automático del navegador al presionar la rueda (Windows).
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 1) e.preventDefault()
  })
  // La órbita puede bajar del suelo: desde abajo se ocultan pisos y terreno para ver techos y cielos.
  let free = false,
    grounds: T.Object3D[] = []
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
    return new T.Vector3(Math.cos(alt) * Math.sin(az), Math.sin(alt), Math.cos(alt) * Math.cos(az) * (patio ? 1 : -1))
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
          place()
        } catch {
          fail()
        }
      })
  }
  const tour = walker(camera, controls.target, canvas, () => read().p, render)
  const box3 = new T.Box3(),
    tip = new T.Vector3()
  // El anillo sigue a la pieza mientras se arrastra; las cotas y la lectura se sitúan en pantalla.
  function gauges(obj?: T.Object3D) {
    const w = host.clientWidth,
      h = host.clientHeight
    if (obj && rig.state.active) {
      rig.follow(obj)
      rig.scale(camera)
    }
    const spans = marks.children as HTMLCollectionOf<HTMLElement>
    while (spans.length < shown.length) marks.append(document.createElement('span'))
    for (let i = 0; i < spans.length; i++) {
      const c = shown[i],
        el = spans[i]
      if (!c || !rig.state.active || walking()) {
        el.hidden = true
        continue
      }
      const m = new T.Vector3((c.from[0] + c.to[0]) / 2, rig.base + 0.02, -(c.from[1] + c.to[1]) / 2).project(camera)
      el.hidden = m.z > 1
      el.textContent = fmt(c.d) + ' m'
      el.style.transform = `translate(${Math.round(((m.x + 1) / 2) * w)}px, ${Math.round(((1 - m.y) / 2) * h)}px) translate(-50%, -50%)`
    }
    if (!readout.hidden) readout.style.transform = `translate(${pointer.x + 16}px, ${pointer.y + 14}px)`
  }
  // Barra flotante: se sitúa sobre la pieza seleccionada en cada fotograma.
  function place() {
    const obj = read().id ? scene.getObjectByName('piece/' + read().id) : undefined
    gauges(obj)
    const bar = host.querySelector<HTMLElement>('.objbar')
    if (!bar) return
    if (!obj || walking()) {
      bar.style.visibility = 'hidden'
      return
    }
    box3.setFromObject(obj)
    if (box3.isEmpty()) box3.setFromCenterAndSize(obj.getWorldPosition(tip), new T.Vector3(0.2, 0.2, 0.2))
    box3.getCenter(tip)
    tip.y = box3.max.y
    tip.project(camera)
    // Si el gizmo está visible, la barra va por encima de la flecha de altura.
    if (rig.state.active && rig.state.lifts) {
      const top = new T.Vector3(tip.x, tip.y, tip.z)
      const arrow = rig.root
        .localToWorld(new T.Vector3(0, 0, 0))
        .setY(box3.max.y + 0.9)
        .project(camera)
      if (arrow.z <= 1 && arrow.y > top.y) tip.copy(arrow)
    }
    const w = host.clientWidth,
      h = host.clientHeight
    if (tip.z > 1) {
      bar.style.visibility = 'hidden'
      return
    }
    const x = Math.min(Math.max(((tip.x + 1) / 2) * w, bar.offsetWidth / 2 + 6), w - bar.offsetWidth / 2 - 6),
      y = Math.min(Math.max(((1 - tip.y) / 2) * h - 18, bar.offsetHeight + 8), h - 8)
    bar.style.visibility = ''
    bar.style.transform = `translate(${Math.round(x - bar.offsetWidth / 2)}px, ${Math.round(y - bar.offsetHeight)}px)`
  }
  const walking = () => read().camera === 'walk' && !read().mini
  const snapshot = () => {
    const v = camera.position,
      t = controls.target
    return {
      x: v.x,
      y: v.y,
      z: -v.z,
      tx: t.x,
      ty: t.y,
      tz: -t.z,
      fov: camera.fov,
      zoom: read().zoom,
    }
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
  const resize = () => {
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(1.55, devicePixelRatio))
    renderer.setSize(w, h)
    rig.size(w, h)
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
    controls.maxPolarAngle = free ? Math.PI * 0.999 : Math.PI * 0.97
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
    sync()
    render()
  }
  function sync() {
    const { p, id, browse, mini } = read()
    const a = p.pieces.find((x) => x.id === id)
    const obj = a && scene.getObjectByName('piece/' + id)
    if (spin || raise) return
    const spins = !!a && turns(a) && a.kind !== 'wall',
      up = !!a && lifts(a)
    if (!a || !obj || browse || mini || walking() || a.locked || legacy(a) || a.zone || (!spins && !up)) {
      rig.detach()
      shown = []
      return
    }
    obj.updateWorldMatrix(true, true)
    rig.attach(obj, a, up, spins)
    rig.size(host.clientWidth, host.clientHeight)
    measure(a)
  }
  // Cotas a los muros de la pieza (o de su posición provisional durante un arrastre).
  function measure(a: Piece) {
    shown = rig.state.active ? clearances(scoped(read().p, a), a) : []
    rig.measures(shown, host.clientWidth, host.clientHeight)
  }
  // Punto del rayo sobre un plano, para arrastrar el anillo o la flecha.
  function onPlane(plane: T.Plane) {
    return ray.ray.intersectPlane(plane, new T.Vector3())
  }
  function begin(what: 'ring' | 'lift', e: PointerEvent) {
    const { p, id } = read()
    const a = p.pieces.find((x) => x.id === id),
      obj = scene.getObjectByName('piece/' + id)
    if (!a || !obj) return
    const center = obj.getWorldPosition(new T.Vector3())
    if (what === 'ring') {
      const q = onPlane(new T.Plane(new T.Vector3(0, 1, 0), -rig.root.position.y))
      if (!q) return
      const t = Math.atan2(-(q.z - center.z), q.x - center.x)
      spin = { a, obj, quat: obj.quaternion.clone(), start: t, last: t, turn: 0, delta: 0 }
    } else {
      const n = camera.position.clone().sub(center).setY(0).normalize()
      const plane = new T.Plane().setFromNormalAndCoplanarPoint(n.lengthSq() ? n : new T.Vector3(0, 0, 1), center)
      const q = onPlane(plane)
      if (!q) return
      raise = { a, obj, y0: obj.position.y, start: q.y, plane, sill: a.sill ?? 0 }
    }
    canvas.setPointerCapture(e.pointerId)
    controls.enabled = false
    readout.hidden = false
    pointer = local(e)
    swing(e)
  }
  const local = (e: PointerEvent) => {
    const r = host.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  // Giro o altura en vivo, con imán: 1° (Mayús: 15°) y a múltiplos de 45° a menos de 2°.
  function swing(e: PointerEvent) {
    pointer = local(e)
    if (spin) {
      const center = spin.obj.getWorldPosition(new T.Vector3())
      const q = onPlane(new T.Plane(new T.Vector3(0, 1, 0), -rig.root.position.y))
      if (q) {
        const t = Math.atan2(-(q.z - center.z), q.x - center.x)
        spin.turn += wrap(t - spin.last)
        spin.last = t
      }
      const step = e.shiftKey ? 15 : 1
      let deg = Math.round((spin.turn * 180) / Math.PI / step) * step
      const abs = angle(spin.a) + deg,
        near = Math.round(abs / 45) * 45
      if (!e.shiftKey && Math.abs(abs - near) < 2) deg += near - abs
      spin.delta = (deg * Math.PI) / 180
      spin.obj.quaternion.copy(spin.quat)
      spin.obj.rotateY(spin.delta)
      const next = { ...spin.a, rotation: wrap(spin.a.rotation - spin.delta) }
      rig.orient(next.rotation)
      rig.arc(spin.start, spin.delta)
      measure(next)
      readout.innerHTML = '<b>' + (deg > 0 ? '+' : '') + deg + '°</b><small>' + degrees(-next.rotation) + '°</small>'
    } else if (raise) {
      const q = onPlane(raise.plane)
      const step = e.shiftKey ? 0.1 : 0.01
      const sill = Math.max(0, Math.round((raise.sill + (q ? q.y - raise.start : 0)) / step) * step)
      raise.obj.position.y = raise.y0 + sill - raise.sill
      readout.innerHTML = '<b>' + fmt(sill) + ' m</b><small>del suelo</small>'
      raise.a = { ...raise.a, sill }
    }
    outline?.update()
    render()
  }
  function finish(e: PointerEvent) {
    const s = spin,
      r = raise
    spin = undefined
    raise = undefined
    readout.hidden = true
    controls.enabled = !walking()
    rig.arc(null)
    if (s) {
      s.obj.quaternion.copy(s.quat)
      if (Math.abs(s.delta) > 1e-6 && e.type === 'pointerup')
        read().edit({ ...s.a, rotation: wrap(s.a.rotation - s.delta) })
    }
    if (r) {
      r.obj.position.y = r.y0
      if (Math.abs((r.a.sill ?? 0) - r.sill) > 1e-6 && e.type === 'pointerup') read().edit(r.a)
    }
    outline?.update()
    sync()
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
    sync()
    render()
  }
  // Plantas visibles hasta la activa; al cambiar de planta la cámara sube o baja con ella.
  let stackedAt: number | undefined
  function stack() {
    const { p, level } = read()
    const active = storey(p, level)
    for (const l of levelsOf(p)) {
      const g = scene.getObjectByName('level/' + l.id)
      if (g) g.visible = l.index <= active.index
    }
    if (stackedAt !== undefined && stackedAt !== active.elevation && !walking()) {
      const delta = active.elevation - stackedAt
      camera.position.y += delta
      controls.target.y += delta
      controls.update()
    }
    stackedAt = active.elevation
    sync()
    render()
  }
  function build() {
    cleanup()
    const { p, grid } = read()
    const sky = p.sky ?? natural
    const root = architecture(p)
    scene.add(root)
    stack()
    const bounds2 = bounds(p)
    const walls = p.pieces
      .filter((w) => w.kind === 'wall')
      .map((w) => ({
        w,
        objs: [w, ...p.pieces.filter((o) => o.host === w.id)].map((q) => root.getObjectByName('piece/' + q.id)!),
      }))
    const ceilings = p.pieces
      .filter((o) => o.kind === 'ceiling')
      .map((o) => ({
        top: elevationOf(p, o) + (o.sill ?? 0) + o.height,
        obj: root.getObjectByName('piece/' + o.id),
      }))
      .filter((c): c is { top: number; obj: T.Object3D } => !!c.obj)
    cutaways = () => {
      const under = camera.position.y < 0.03 && !walking()
      for (const o of grounds) o.visible = !under
      const interior = !p.patio && (read().camera === 'interior' || (read().mini && p.pieces.some((o) => o.model)))
      // Muros automáticos: al girar, los muros entre la cámara y el centro bajan a un zócalo para ver dentro.
      const auto = interior || (!!read().cutaway && !read().mini && !walking() && !rendering)
      for (const { w, objs } of walls) {
        const distance = (x: number, z: number) => (x - w.x) * Math.sin(w.rotation) + (z - w.z) * Math.cos(w.rotation)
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
      // Con el recorte activo, el techo tampoco debe tapar la capa de suelo que se está editando.
      const editingFloor = auto && ceilings.length > 0 && p.pieces.some((o) => o.id === read().id && isSurface(o))
      for (const c of ceilings) c.obj.visible = !((interior || editingFloor) && camera.position.y > c.top)
    }
    const ctx = {
      cache,
      active: () => !disposed && root.parent === scene,
      notify: mark,
      warn: read().warn,
    }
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
          editableFixtures: !!p.patio.fixtureVersion,
          geometry: {
            ...p.patio.geometry,
            backWallHeight:
              p.pieces.find((o) => o.patioWall?.role === 'fondo')?.height ?? p.patio.geometry.backWallHeight,
            houseHeight: p.pieces.find((o) => o.patioWall?.role === 'fachada')?.height ?? p.patio.geometry.houseHeight,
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
      Object.assign(sun.shadow.camera, {
        left: -10,
        right: 10,
        top: 10,
        bottom: -10,
      })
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
      const look = {
        foto: [1.35, 1, 0.04],
        fisico: [0.3, 0.16, 0],
        estudio: [1, 1, 0],
      }[kind]
      scene.environment = env
      scene.environmentIntensity *= look[1]
      scene.backgroundIntensity = look[0]
      scene.backgroundBlurriness = look[2]
      if (!p.night && env && kind !== 'estudio' && (sky.backdrop ?? true)) scene.background = env
    }
    if (!p.night && (kind === 'estudio' || sky.backdrop === false) && scene.background instanceof T.Texture)
      scene.background = new T.Color(p.patio ? '#d1dbe0' : '#e7ecf1')
    // Only break exact depth ties visually. Geometry and quantities remain metric.
    const painted = new Map<number, number>()
    for (const a of p.pieces) {
      if (!isSurface(a)) continue
      const obj = scene.getObjectByName('piece/' + a.id)
      if (!obj) continue
      if (legacy(a)) {
        obj.position.y = baseY(a,p)
        if (a.kind === 'turf') obj.scale.y = a.height / 0.0235
      }
      if (a.zone?.grade) continue
      const level = Math.round((baseY(a,p) + a.height) * 1e6)
      const rank = painted.get(level) ?? 0
      painted.set(level, rank + 1)
      if (!rank || legacy(a)) continue
      obj.traverse((m) => {
        if (!(m instanceof T.Mesh) || m.userData.trim) return
        for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
          mat.polygonOffset = true
          mat.polygonOffsetUnits = -rank * 2
        }
      })
    }
    renderer.toneMappingExposure = sky.exposure
    renderer.toneMapping =
      sky.tone === 'Neutral' ? T.NeutralToneMapping : sky.tone === 'AgX' ? T.AgXToneMapping : T.ACESFilmicToneMapping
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
    // Piezas planas a ras del suelo (terreno, pisos, césped, losas, cuadrícula) que se ocultan bajo el suelo.
    scene.updateMatrixWorld(true)
    const extent = new T.Box3()
    grounds = []
    scene.traverse((o) => {
      if (o instanceof T.GridHelper) grounds.push(o)
      else if (o instanceof T.Mesh && !o.children.length && extent.setFromObject(o).max.y <= 0.08) grounds.push(o)
    })
    mark()
  }
  let drag:
    | {
        a: Piece
        obj: T.Object3D
        start: V
        old: T.Vector3
        x: number
        y: number
        next?: Piece
        elevation: number
      }
    | undefined
  const ray = new T.Raycaster(),
    ground = new T.Plane(new T.Vector3(0, 1, 0), 0)
  // Punto del suelo bajo el cursor, a la altura de la planta activa (o de la pieza que se arrastra).
  function hit(e: PointerEvent | DragEvent, elevation = storey(read().p, read().level).elevation): V {
    ground.constant = -elevation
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
    if (tool.startsWith('model:') || tool.startsWith('fx:') || tool.startsWith('new:') || /^(flora|luz):/.test(tool)) {
      e.stopImmediatePropagation()
      const location = snapPoint(p, start, step)
      put(tool, location, location)
      return
    }
    // Solo navegar: el clic queda para OrbitControls, sin seleccionar ni arrastrar.
    if (read().browse) return
    // Un clic sobre el anillo o la flecha lo maneja el gizmo.
    const what = rig.pick(ray)
    if (what) {
      e.stopImmediatePropagation()
      begin(what, e)
      return
    }
    let o: T.Object3D | null =
      ray.intersectObjects(scene.children, true).find((i) => {
        if (!(i.object instanceof T.Mesh)) return false
        let parent: T.Object3D | null = i.object
        while (parent) {
          if (!parent.visible || parent.name === 'gizmo') return false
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
    const elevation = elevationOf(read().p, a)
    drag = {
      a,
      obj: o,
      old: o.position.clone(),
      start: hit(e, elevation),
      elevation,
      x: e.clientX,
      y: e.clientY,
    }
  }
  function motion(e: PointerEvent) {
    if (spin || raise) {
      hit(e)
      swing(e)
      return
    }
    if (!drag && rig.state.active) {
      hit(e)
      const what = rig.pick(ray)
      canvas.style.cursor = what === 'ring' ? 'grab' : what === 'lift' ? 'ns-resize' : ''
      if (rig.highlight(what)) render()
    }
    if (!drag || Math.hypot(drag.x - e.clientX, drag.y - e.clientY) < 4) return
    const { obj, a, start } = drag,
      [x, z] = hit(e, drag.elevation),
      here = scoped(read().p, a)
    const next = move(here, a, snapPoint(here, [a.x + x - start[0], a.z + z - start[1]], read().step))
    drag.next = next
    obj.position.set(next.x, drag.old.y, legacy(a) ? next.z : -next.z)
    if (rig.state.active) measure(next)
    peers(next.x - a.x, next.z - a.z)
    outline?.update()
    render()
  }
  function peers(dx: number, dz: number) {
    if (drag) shift(drag.a, dx, dz)
  }
  // Huecos del muro y otros muebles seleccionados acompañan a la pieza mientras se mueve.
  function shift(a: Piece, dx: number, dz: number) {
    for (const m of read().p.pieces) {
      if (m.id === a.id || (m.host !== a.id && (!read().selected.includes(m.id) || m.kind !== 'asset'))) continue
      const peer = scene.getObjectByName('piece/' + m.id)
      if (peer) peer.position.set(m.x + dx, peer.position.y, -m.z - dz)
    }
    more.forEach((o) => o.update())
  }
  function up(e: PointerEvent) {
    if (spin || raise) {
      finish(e)
      return
    }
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
    if (!t.startsWith('model:') && !t.startsWith('fx:') && !t.startsWith('new:')) {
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
  // Las texturas de los muebles paramétricos llegan después: se vuelve a dibujar.
  const stopTextures = onFixtureTexture(() => mark())
  return {
    build,
    focus,
    mark,
    load,
    stack,
    redraw: render,
    zoom: () => {
      resize()
    },
    dispose() {
      disposed = true
      stopTextures()
      if (read().bridge.current === bridge) read().bridge.current = null
      tour.dispose()
      rig.dispose()
      readout.remove()
      marks.remove()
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
  useEffect(() => api.current?.mark(), [props.id, props.selected.join(), props.browse])
  useEffect(() => api.current?.redraw(), [props.cutaway])
  useEffect(() => api.current?.stack(), [props.level])
  const shot = props.p.shots?.find((s) => s.id === props.camera)
  useEffect(() => api.current?.focus(), [props.p.id, props.reset, props.camera, props.mini, shot])
  useEffect(() => api.current?.zoom(), [props.zoom, props.mini, props.p.id])
  const a = props.p.pieces.find((o) => o.id === props.id)
  return (
    <div className={'viewport' + (props.browse ? ' browse' : '')} ref={host}>
      {error && <p>3D no disponible. Activa WebGL 2 o continúa en el plano 2D.</p>}
      {a && props.tools && !props.browse && !props.mini && !error && !legacy(a) && (
        <ObjectBar a={a} many={props.selected.length > 1} tools={props.tools} />
      )}
    </div>
  )
}

function ObjectBar({ a, many, tools }: { a: Piece; many: boolean; tools: ObjectTools }) {
  const b = (title: string, label: ReactNode, on: () => void, active = false) => (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active || undefined}
      className={active ? 'on' : ''}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={on}
    >
      {label}
    </button>
  )
  if (a.locked)
    return (
      <div className="objbar" style={{ visibility: 'hidden' }}>
        <span className="dims">{a.label} · bloqueado</span>
        {b('Desbloquear', <LockOpen />, tools.lock)}
      </div>
    )
  const dims =
    a.kind === 'wall'
      ? fmt(a.width) + ' × ' + fmt(a.depth) + ' × ' + fmt(a.height) + ' m'
      : a.zone
        ? a.label
        : fmt(a.width) + ' × ' + fmt(a.depth) + ' × ' + fmt(a.height) + ' m'
  return (
    <div className="objbar" style={{ visibility: 'hidden' }} role="toolbar" aria-label="Acciones del objeto">
      {turns(a) && b('Girar 90°', <RotateCwSquare />, tools.turn)}
      {!a.host && b('Duplicar · Ctrl+D', <Copy />, tools.duplicate)}
      {a.model && !many && b(a.mirror ? 'Quitar espejo' : 'Espejo', <FlipHorizontal2 />, tools.mirror, !!a.mirror)}
      {a.model && !many && b('Reemplazar modelo', <Replace />, tools.replace)}
      {a.kind === 'asset' && b('Ocultar', <EyeOff />, tools.hide)}
      {a.kind === 'asset' && b('Bloquear', <Lock />, tools.lock)}
      {b('Eliminar · Supr', <Trash2 />, tools.erase)}
      <span className="dims">
        {dims}
        {lifts(a) && !a.zone ? ' · ' + fmt(a.sill ?? 0) + ' m del suelo' : ''}
      </span>
    </div>
  )
}
