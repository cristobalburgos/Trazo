import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { attach, disposeMesh, library } from '../meshes'
import { piece } from '../model'
import type { Choice } from './catalog'

export function showroom(node: HTMLDivElement, status: (s: string) => void) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.84
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  node.append(renderer.domElement)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.001, 100)
  const room = new RoomEnvironment(),
    pmrem = new T.PMREMGenerator(renderer)
  const env = pmrem.fromScene(room, 0.04, 0.1, 100, { size: 128 })
  room.dispose()
  pmrem.dispose()
  scene.environment = env.texture
  scene.environmentIntensity = 0.53
  const key = new T.DirectionalLight(0xfff4df, 1.8)
  key.position.set(3, 6, 4)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.normalBias = 0.003
  key.shadow.radius = 4
  Object.assign(key.shadow.camera, { left: -1, right: 1, bottom: -1, top: 1 })
  key.shadow.camera.updateProjectionMatrix()
  const plane = new T.Mesh(new T.PlaneGeometry(5, 5), new T.ShadowMaterial({ opacity: 0.15 }))
  plane.rotation.x = -Math.PI / 2
  plane.receiveShadow = true
  scene.add(plane, key, new T.HemisphereLight(0xffffff, 0xe5edff, 0.7))
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enablePan = false
  controls.maxPolarAngle = Math.PI * 0.495
  controls.minDistance = 0.47
  controls.maxDistance = 8
  const render = () => renderer.render(scene, camera)
  controls.addEventListener('change', render)
  const fit = () => {
    camera.position
      .set(0.58, 0.38, 1)
      .normalize()
      .multiplyScalar(1.95 / Math.min(1, camera.aspect))
    controls.update()
    render()
  }
  const resize = new ResizeObserver(() => {
    const w = node.clientWidth,
      h = node.clientHeight
    if (!w || !h) return
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h)
    fit()
  })
  resize.observe(node)
  const cache = library()
  let stage: T.Group | undefined
  function clear() {
    if (!stage) return
    stage.removeFromParent()
    stage.traverse((o) => {
      if (o instanceof T.Mesh) disposeMesh(o)
    })
    stage = undefined
  }
  function show(v: Choice) {
    clear()
    const holder = (stage = new T.Group()),
      object = new T.Group()
    scene.add(holder)
    holder.add(object)
    const length = Math.hypot(v.width, v.height, v.depth)
    holder.scale.setScalar(1 / length)
    plane.position.y = holder.position.y = -v.height / 2 / length
    plane.visible = ['floor', 'surface', 'opening'].includes(v.base.placement)
    const item = {
      ...piece('asset', v.base.name, 0, 0, v.width, v.depth, v.height),
      model: v.base.id,
      originalVariant: v.id,
    }
    void attach(object, item, {
      cache,
      active: () => stage === holder,
      notify: () => {
        render()
        status('')
      },
      warn: status,
    })
  }
  return {
    show,
    fit,
    dispose() {
      resize.disconnect()
      controls.dispose()
      clear()
      cache.dispose()
      disposeMesh(plane)
      key.shadow.dispose()
      env.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}
