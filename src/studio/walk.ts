import * as T from 'three'
import { ground } from './land'
import { walkable, natural } from './views'
import type { Project } from './model'

export function walker(
  camera: T.PerspectiveCamera,
  target: T.Vector3,
  canvas: HTMLCanvasElement,
  project: () => Project,
  draw: () => void,
) {
  let active = false,
    yaw = 0,
    pitch = 0,
    frame = 0,
    last = 0
  let pointer: { x: number; y: number; id: number } | null = null
  const keys = new Set<string>()
  function update() {
    const x = camera.position.x,
      z = -camera.position.z,
      p = project()
    const eye = (p.sky ?? natural).eye
    camera.position.y = ground(p, [x, z]) + eye
    target
      .copy(camera.position)
      .add(new T.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)))
    camera.lookAt(target)
    draw()
  }
  function step(x: number, z: number) {
    if (!active) return
    const p = project(),
      eye = (p.sky ?? natural).eye
    const n = Math.max(1, Math.ceil(Math.hypot(x, z) / 0.06))
    const dx = (Math.cos(yaw) * x + Math.sin(yaw) * z) / n,
      dz = (-Math.sin(yaw) * x + Math.cos(yaw) * z) / n
    let u = camera.position.x,
      v = -camera.position.z
    for (let i = 0; i < n; i++) {
      if (walkable(p, [u + dx, v], eye)) u += dx
      if (walkable(p, [u, v + dz], eye)) v += dz
    }
    camera.position.set(u, eye, -v)
    update()
  }
  function tick(now: number) {
    frame = 0
    if (!active || !keys.size) return
    const dt = Math.min(0.08, (now - last) / 1000)
    last = now
    const held = (...names: string[]) => Number(names.some((k) => keys.has(k)))
    yaw += dt * 1.6 * (held('ArrowRight') - held('ArrowLeft'))
    const dx = held('KeyD') - held('KeyA'),
      dz = held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown')
    const v = (dt * 1.85) / Math.max(1, Math.hypot(dx, dz))
    step(dx * v, dz * v)
    frame = requestAnimationFrame(tick)
  }
  function key(e: KeyboardEvent) {
    if (e.type === 'keyup') {
      keys.delete(e.code)
      return
    }
    if (
      !active ||
      e.ctrlKey ||
      e.metaKey ||
      /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName) ||
      document.querySelector('[role=dialog]')
    )
      return
    if (!['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
      return
    e.preventDefault()
    e.stopImmediatePropagation()
    keys.add(e.code)
    if (!frame) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }
  function blur() {
    keys.clear()
    pointer = null
  }
  function down(e: PointerEvent) {
    if (!active) return
    e.stopImmediatePropagation()
    canvas.setPointerCapture(e.pointerId)
    pointer = { x: e.clientX, y: e.clientY, id: e.pointerId }
  }
  function move(e: PointerEvent) {
    if (!active || !pointer || e.pointerId !== pointer.id) return
    yaw -= (e.clientX - pointer.x) * 0.005
    pitch = T.MathUtils.clamp(pitch + (e.clientY - pointer.y) * 0.005, -1.34, 1.34)
    pointer.x = e.clientX
    pointer.y = e.clientY
    update()
  }
  const release = () => {
    pointer = null
  }
  window.addEventListener('keydown', key, true)
  window.addEventListener('keyup', key, true)
  window.addEventListener('blur', blur)
  canvas.addEventListener('pointerdown', down, true)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('lostpointercapture', release)
  return {
    step,
    update,
    enable(on: boolean) {
      active = on
      blur()
      if (on) {
        const v = target.clone().sub(camera.position).normalize()
        yaw = Math.atan2(v.x, -v.z)
        pitch = Math.asin(v.y)
        update()
      }
    },
    dispose() {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', key, true)
      window.removeEventListener('keyup', key, true)
      window.removeEventListener('blur', blur)
      canvas.removeEventListener('pointerdown', down, true)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('lostpointercapture', release)
    },
  }
}
