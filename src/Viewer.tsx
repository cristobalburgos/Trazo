import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import {
  BoxHelper, Object3D, Plane, Raycaster, Vector2,
  ACESFilmicToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { patioConfig, type Geometry } from './model'
import { loadPhotoMaterials, type PhotoMaterials } from './sceneMaterials'
import { createWorld, type SceneOptions } from './scene'
import './Viewer.css'

export type CameraKey = 'patio' | 'aerial' | 'door' | 'back' | 'left' | 'right' | 'laundry'

interface Editor {
  editable:boolean
  selected:string
  snap:number
  onSelect:(id:string)=>void
  onMove:(id:string,x:number,z:number)=>void
}
interface ViewerProps extends Editor {
  options: SceneOptions
  camera: CameraKey
  reset: number
  onFailure?: (message: string | null) => void
}

type Action = 'forward' | 'back' | 'turnLeft' | 'turnRight' | 'stepLeft' | 'stepRight'
type Point = [x: number, y: number, z: number]

const { width, depth } = patioConfig.patio
const eyeHeight = 1.6
const walkSpeed = 1.75
const turnSpeed = 1.65
const fieldOfView = 59
const keyActions: Partial<Record<string, Action>> = {
  w: 'forward',
  s: 'back',
  a: 'stepLeft',
  d: 'stepRight',
  arrowup: 'forward',
  arrowdown: 'back',
  arrowleft: 'turnLeft',
  arrowright: 'turnRight',
}
const movementButtons: { action: Action; symbol: string; label: string }[] = [
  { action: 'forward', symbol: '↑', label: 'Avanzar' },
  { action: 'turnLeft', symbol: '↶', label: 'Girar a la izquierda' },
  { action: 'back', symbol: '↓', label: 'Retroceder' },
  { action: 'turnRight', symbol: '↷', label: 'Girar a la derecha' },
]

function preset(key: CameraKey, g: Geometry): [Point, Point] {
  const passageLeft = g.leftPassageWidth / 2
  const passageRight = width - g.rightPassageWidth / 2
  switch (key) {
    case 'patio':
      return [[width/2, 7.95, depth-.28], [width/2, .45, 2.72]]
    case 'aerial':
      return [[width + 2.9, g.houseHeight + 4.4, depth + 4.6], [width / 2, 1.55, 1.05]]
    case 'door':
      return [[g.doorX, eyeHeight, 0.32], [width * 0.48, 1.25, depth * 0.82]]
    case 'back':
      return [[width * 0.24, eyeHeight, depth - 0.34], [width * 0.55, 1.43, 0]]
    case 'left':
      return [[passageLeft, eyeHeight, 0.42], [passageLeft, 1.35, -g.leftPassageLength * 0.72]]
    case 'right':
      return [[passageRight, eyeHeight, 0.43], [passageRight, 1.32, -g.rightPassageLength * 0.75]]
    case 'laundry':
      return [
        [passageLeft, eyeHeight, -Math.max(0.23, g.leftPassageLength - g.laundryLength - 0.85)],
        [passageLeft, 1.42, -g.leftPassageLength + 0.15],
      ]
  }
}

function canStand(x: number, worldZ: number, g: Geometry) {
  const z = -worldZ
  const margin = Math.max(0.2, g.wallThickness / 2 + 0.13)
  if (x < margin || x > width - margin || z > depth - margin) return false
  if (z >= margin) return true
  if (x <= g.leftPassageWidth - 0.16) return z >= -g.leftPassageLength + margin
  if (x >= width - g.rightPassageWidth + 0.16) return z >= -g.rightPassageLength + margin
  return false
}

function connectViewer(host: HTMLDivElement, reportFailure: (message: string) => void, editor:()=>Editor) {
  const canvas = document.createElement('canvas')
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', 'Vista tridimensional interactiva del patio')
  const context = canvas.getContext('webgl2', { alpha: false, antialias: true })
  if (!context) throw new Error('WebGL 2 no está disponible')

  const renderer = new WebGLRenderer({ canvas, context, antialias: true })
  renderer.setClearColor('#d7e1e0')
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  const scene = new Scene()
  const camera = new PerspectiveCamera(fieldOfView, 1, 0.075, 95)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.dampingFactor = 0.13
  controls.minDistance = 0.38
  controls.maxDistance = 34
  controls.maxPolarAngle = 1.9
  controls.zoomSpeed = 0.84
  controls.rotateSpeed = 0.76
  const direction = new Vector3()
  const displacement = new Vector3()
  const activeKeys = new Map<string, Action>()
  const activeButtons = new Set<Action>()
  const pointer = { id: -1, x: 0, y: 0 }
  let geometry: Geometry | null = null
  let removeWorld: (() => void) | undefined
  let lastPreset: CameraKey = 'aerial'
  let frameId = 0
  let previousTime = 0
  let walking = false
  let failed = false
  let disposed = false
  let yaw = 0
  let pitch = 0

  function stopMovement() {
    activeKeys.clear()
    activeButtons.clear()
    pointer.id = -1
  }

  function fail(message: string) {
    if (failed || disposed) return
    failed = true
    cancelAnimationFrame(frameId)
    frameId = 0
    stopMovement()
    reportFailure(message)
  }

  function invalidate() {
    if (!frameId && !failed && !disposed) frameId = requestAnimationFrame(draw)
  }

  function look() {
    const horizontal = Math.cos(pitch)
    direction.set(Math.sin(yaw) * horizontal, Math.sin(pitch), -Math.cos(yaw) * horizontal)
    camera.lookAt(displacement.copy(camera.position).add(direction))
  }

  function rememberLook() {
    camera.getWorldDirection(direction)
    yaw = Math.atan2(direction.x, -direction.z)
    pitch = Math.asin(direction.y)
  }

  function move(actions: ReadonlySet<Action>, seconds: number) {
    if (!geometry) return
    const turn = Number(actions.has('turnRight')) - Number(actions.has('turnLeft'))
    yaw += turnSpeed * turn * seconds
    const ahead = Number(actions.has('forward')) - Number(actions.has('back'))
    const aside = Number(actions.has('stepRight')) - Number(actions.has('stepLeft'))
    if (ahead || aside) {
      const step = (walkSpeed * seconds) / Math.hypot(ahead, aside)
      const nextX = camera.position.x + step * (Math.sin(yaw) * ahead + Math.cos(yaw) * aside)
      const nextZ = camera.position.z + step * (-Math.cos(yaw) * ahead + Math.sin(yaw) * aside)
      if (canStand(nextX, camera.position.z, geometry)) camera.position.x = nextX
      if (canStand(camera.position.x, nextZ, geometry)) camera.position.z = nextZ
    }
    look()
  }

  function draw(time: number) {
    frameId = 0
    if (failed || disposed) return
    try {
      const elapsed = Math.max(0, Math.min((time - previousTime) / 1000, 0.046))
      previousTime = time
      if (walking) {
        if (activeKeys.size || activeButtons.size) {
          move(new Set([...activeKeys.values(), ...activeButtons]), elapsed)
          invalidate()
        }
      } else {
        controls.update()
      }
      renderer.render(scene, camera)
    } catch {
      fail('La vista 3D encontró un error al dibujar la escena.')
    }
  }

  function updateProjection() {
    const verticalField = lastPreset === 'back' ? 61 : fieldOfView
    const horizontalSpace = Math.max(1, 0.82 / camera.aspect)
    camera.fov = Math.min(73, Math.atan(Math.tan(verticalField * Math.PI / 360) * horizontalSpace) * 360 / Math.PI)
    camera.updateProjectionMatrix()
  }

  function resize() {
    if (failed || disposed) return
    const rect = host.getBoundingClientRect()
    if (rect.width < 1 || rect.height < 1) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65))
    renderer.setSize(rect.width, rect.height, false)
    camera.aspect = rect.width / rect.height
    updateProjection()
    invalidate()
  }

  function applyPreset(key: CameraKey) {
    lastPreset = key
    if (!geometry) return
    updateProjection()
    const [position, target] = preset(walking && (key === 'aerial'||key==='patio') ? 'door' : key, geometry)
    const [x, y, z] = position
    const [tx, ty, tz] = target
    if (walking && !canStand(x, -z, geometry)) {
      const [safeX, , safeZ] = preset('door', geometry)[0]
      camera.position.set(safeX, eyeHeight, -safeZ)
    } else {
      camera.position.set(x, y, -z)
    }
    camera.lookAt(tx, ty, -tz)
    if (walking) {
      rememberLook()
    } else {
      controls.target.set(tx, ty, -tz)
      // Flush a queued drag before applying the exact reset pose.
      controls.enableDamping = false
      controls.update()
      camera.position.set(x, y, -z)
      controls.target.set(tx, ty, -tz)
      controls.update()
      controls.enableDamping = true
    }
    invalidate()
  }

  function setWalking(value: boolean) {
    if (walking === value) return
    stopMovement()
    walking = value
    controls.enabled = !walking
    if (walking) {
      if (geometry && !canStand(camera.position.x, camera.position.z, geometry)) {
        applyPreset(lastPreset)
      } else {
        camera.position.y = eyeHeight
        rememberLook()
      }
    } else {
      camera.getWorldDirection(direction)
      controls.target.copy(camera.position).addScaledVector(direction, 2.3)
      controls.update()
    }
    invalidate()
  }

  function onKeyDown(event: KeyboardEvent) {
    const key = event.key.toLowerCase()
    const action = keyActions[key]
    if (!walking || !action || event.altKey || event.metaKey || event.ctrlKey) return
    event.preventDefault()
    activeKeys.set(key, action)
    invalidate()
  }

  function onKeyUp(event: KeyboardEvent) {
    const key = event.key.toLowerCase()
    if (activeKeys.delete(key)) event.preventDefault()
  }

  function onPointerDown(event: PointerEvent) {
    if (!walking || pointer.id !== -1 || event.button !== 0) return
    canvas.focus({ preventScroll: true })
    canvas.setPointerCapture(event.pointerId)
    pointer.id = event.pointerId
    pointer.x = event.clientX
    pointer.y = event.clientY
  }

  function onPointerMove(event: PointerEvent) {
    if (!walking || event.pointerId !== pointer.id) return
    const gain = event.pointerType === 'mouse' ? 0.004 : 0.0055
    yaw += (event.clientX - pointer.x) * gain
    pitch = Math.max(-1.18, Math.min(1.18, pitch - (event.clientY - pointer.y) * gain))
    pointer.x = event.clientX
    pointer.y = event.clientY
    look()
    invalidate()
  }

  function onPointerEnd(event: PointerEvent) {
    if (event.pointerId === pointer.id) pointer.id = -1
  }

  function onContextLost(event: Event) {
    event.preventDefault()
    fail('El navegador perdió el contexto WebGL durante la sesión.')
  }

  const ray=new Raycaster()
  const dragPlane=new Plane(new Vector3(0,1,0),0)
  const intersection=new Vector3()
  const outline=new BoxHelper(new Object3D(),0xff942a)
  outline.material.depthTest=false
  outline.renderOrder=10
  outline.visible=false
  scene.add(outline)
  let moving:{id:string;pointer:number;object:Object3D;start:Vector3;offsetX:number;offsetZ:number}|null=null
  function highlight(id=editor().selected) {
    const object=scene.getObjectByName('piece/'+id)
    outline.visible=!!object && editor().editable
    if(object && outline.visible) {object.updateWorldMatrix(true,true);outline.setFromObject(object)}
    invalidate()
  }
  function aim(e:PointerEvent) {
    const r=canvas.getBoundingClientRect()
    ray.setFromCamera(new Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera)
  }
  function pick(e:PointerEvent) {
    if(!editor().editable || walking || e.button!==0 || moving) return
    aim(e)
    const hit=ray.intersectObjects(scene.children,true).find(h=>h.object!==outline && h.object.type!=='LineSegments' && h.object.type!=='Points')
    if(!hit) return
    let obj:Object3D|null=hit.object
    while(obj && !obj.name.startsWith('piece/')) obj=obj.parent
    if(!obj) return
    const id=obj.name.slice(6)
    e.stopImmediatePropagation();e.preventDefault()
    controls.enabled=false
    canvas.setPointerCapture(e.pointerId)
    dragPlane.constant=-hit.point.y
    moving={id,pointer:e.pointerId,object:obj,start:obj.position.clone(),offsetX:obj.position.x-hit.point.x,offsetZ:obj.position.z+hit.point.z}
    editor().onSelect(id);highlight(id)
  }
  function shift(e:PointerEvent) {
    if(!moving || e.pointerId!==moving.pointer) return
    e.stopImmediatePropagation();aim(e)
    if(!ray.ray.intersectPlane(dragPlane,intersection)) return
    const step=editor().snap
    const snap=(n:number)=>Math.round(n/step)*step
    const p=moving.object.position
    p.x=Math.max(0,Math.min(width,snap(intersection.x+moving.offsetX)))
    p.z=Math.max(-Math.max(geometry?.leftPassageLength??0,geometry?.rightPassageLength??0),Math.min(depth,snap(-intersection.z+moving.offsetZ)))
    if(moving.id.startsWith('solar-')) p.z=5.55
    if(currentWorld?.lampType==='Aplique' && moving.id.startsWith('light-')) {
      const d=Math.min(p.x,width-p.x,depth-p.z)
      if(d===p.x)p.x=.08;else if(d===width-p.x)p.x=width-.08;else p.z=depth-.08
    }
    highlight(moving.id)
  }
  function finish(e:PointerEvent) {
    if(!moving || e.pointerId!==moving.pointer) return
    const drag=moving;moving=null
    e.stopImmediatePropagation();controls.enabled=!walking
    if(e.type==='pointerup' && !drag.start.equals(drag.object.position)) editor().onMove(drag.id,drag.object.position.x,drag.object.position.z)
    else drag.object.position.copy(drag.start)
    highlight(drag.id)
  }
  canvas.addEventListener('pointerdown',pick,true)
  canvas.addEventListener('pointermove',shift,true)
  for(const type of ['pointerup','pointercancel','lostpointercapture'] as const) canvas.addEventListener(type,finish,true)
  controls.addEventListener('change', invalidate)
  canvas.addEventListener('webglcontextlost', onContextLost)
  canvas.addEventListener('keydown', onKeyDown)
  canvas.addEventListener('keyup', onKeyUp)
  canvas.addEventListener('blur', stopMovement)
  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('lostpointercapture', onPointerEnd)
  window.addEventListener('blur', stopMovement)
  window.addEventListener('resize', resize)
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null
  observer?.observe(host)
  host.append(canvas)
  resize()

  let photos: PhotoMaterials | null = null
  let currentWorld: SceneOptions | null = null
  function rebuildWorld(options: SceneOptions) {
      if (failed || disposed) return
      geometry = options.geometry
      try {
        removeWorld?.()
        removeWorld = undefined
        removeWorld = createWorld(scene, options, photos)
        moving=null;controls.enabled=!walking;highlight()
        if (walking && !canStand(camera.position.x, camera.position.z, geometry)) {
          applyPreset(lastPreset)
        }
        invalidate()
      } catch {
        fail('No se pudo preparar la escena tridimensional.')
      }
  }
  void loadPhotoMaterials().then(materials => {
    if (failed || disposed) { materials.dispose(); return }
    photos = materials
    if (currentWorld) rebuildWorld(currentWorld)
  })
  return {
    highlight,
    updateWorld(options: SceneOptions) {
      currentWorld = options
      rebuildWorld(options)
    },
    applyPreset,
    setWalking,
    focus() {
      canvas.focus({ preventScroll: true })
    },
    hold(action: Action, pressed: boolean) {
      if (pressed) activeButtons.add(action)
      else activeButtons.delete(action)
      invalidate()
    },
    nudge(action: Action) {
      if (!walking || failed || disposed) return
      move(new Set([action]), 0.14)
      invalidate()
    },
    dispose() {
      disposed = true
      outline.dispose(); scene.remove(outline)
      cancelAnimationFrame(frameId)
      observer?.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('blur', stopMovement)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      canvas.removeEventListener('keydown', onKeyDown)
      canvas.removeEventListener('keyup', onKeyUp)
      canvas.removeEventListener('blur', stopMovement)
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('lostpointercapture', onPointerEnd)
      controls.removeEventListener('change', invalidate)
      controls.dispose()
      removeWorld?.()
      photos?.dispose()
      renderer.dispose()
      if (!context.isContextLost()) renderer.forceContextLoss()
      canvas.remove()
    },
  }
}

export function Viewer({ options, camera, reset, onFailure, ...editor }: ViewerProps) {
  const host = useRef<HTMLDivElement>(null)
  const viewer = useRef<ReturnType<typeof connectViewer> | null>(null)
  const editRef=useRef(editor)
  editRef.current=editor
  const failureCallback = useRef(onFailure)
  const [attempt, setAttempt] = useState(0)
  const [failure, setFailure] = useState<string | null>(null)
  const [walking, setWalking] = useState(false)

  useEffect(() => {
    failureCallback.current = onFailure
  }, [onFailure])

  useEffect(() => {
    if (!host.current) return
    const report = (message: string) => {
      setFailure(message)
      failureCallback.current?.(message)
    }
    try {
      viewer.current = connectViewer(host.current, report,()=>editRef.current)
      setFailure(null)
      failureCallback.current?.(null)
    } catch {
      report('No fue posible iniciar WebGL 2 en este navegador o dispositivo.')
    }
    return () => {
      viewer.current?.dispose()
      viewer.current = null
    }
  }, [attempt])

  useEffect(() => {
    viewer.current?.updateWorld(options)
  }, [options, attempt])

  useEffect(() => {
    if (camera === 'aerial' || camera==='patio') {
      viewer.current?.setWalking(false)
      setWalking(false)
    }
    viewer.current?.applyPreset(camera)
  }, [camera, reset, attempt])

  useEffect(()=>{viewer.current?.highlight()},[editor.selected,editor.editable])

  function changeMode(mode: boolean) {
    viewer.current?.setWalking(mode)
    setWalking(mode)
    if (mode) viewer.current?.focus()
  }

  function hold(event: ReactPointerEvent<HTMLButtonElement>, action: Action) {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    viewer.current?.nudge(action)
    viewer.current?.hold(action, true)
  }

  return (
    <div className={failure ? 'patio-viewer is-unavailable' : 'patio-viewer'}>
      <div ref={host} className="patio-viewer-canvas" aria-hidden={Boolean(failure)} />
      {failure ? (
        <div className="patio-viewer-error" role="status">
          <strong>Vista 3D no disponible</strong>
          <p>{failure} Puedes continuar con el plano 2D.</p>
          <button type="button" onClick={() => {
            setWalking(false)
            setAttempt((value) => value + 1)
          }}>Reintentar 3D</button>
        </div>
      ) : (
        <>
          {editor.editable && editor.selected && options.items.some(i=>i.id===editor.selected) && <span className="piece-name">{options.items.find(i=>i.id===editor.selected)?.label ?? editor.selected}</span>}
          <div className="patio-viewer-tools">
            <div className="patio-viewer-modes" role="group" aria-label="Modo de cámara">
              <button type="button" aria-pressed={!walking} onClick={() => changeMode(false)}>Órbita</button>
              <button type="button" aria-pressed={walking} onClick={() => changeMode(true)}>Recorrer</button>
            </div>
            <span className="patio-viewer-instruction">
              {walking ? 'Arrastra para mirar' : editor.editable ? 'Arrastra una pieza para moverla · arrastra el fondo para girar' : 'Arrastra para girar · rueda o pellizca para acercar'}
              {walking && <span className="patio-viewer-desktop"> · WASD o flechas</span>}
            </span>
          </div>
          {walking && (
            <div className="patio-viewer-pad" role="group" aria-label="Controles de recorrido">
              {movementButtons.map(({ action, symbol, label }) => (
                <button
                  type="button"
                  key={action}
                  title={label}
                  aria-label={label}
                  data-action={action}
                  onPointerDown={(event) => hold(event, action)}
                  onPointerUp={() => viewer.current?.hold(action, false)}
                  onPointerCancel={() => viewer.current?.hold(action, false)}
                  onLostPointerCapture={() => viewer.current?.hold(action, false)}
                  onClick={(event) => { if (event.detail === 0) viewer.current?.nudge(action) }}
                >
                  {symbol}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
