import {stones as gardenStones} from './garden'
import * as THREE from 'three'
import type { PhotoMaterials } from './sceneMaterials'
import { getAccessZones, patioConfig, type Geometry, type Item } from './model'

export type SceneOptions = {
  compact?:boolean
  editableWalls?:boolean
  // Lavandería, aire acondicionado y aplique ya son piezas del proyecto.
  editableFixtures?:boolean
  geometry: Geometry
  items: Item[]
  originalFloor: boolean
  before: boolean
  night: boolean
  finish:string
  cloth:string
  paintedPots:boolean
  lampType:string
  lights: boolean
  pebbles: boolean
  warmWalls: boolean
  whitePillars: boolean
}

type Surface = 'gravel' | 'turf' | 'plaster' | 'weathered' | 'cement' | 'paver'

const swatches = new Map<Surface, { color: HTMLCanvasElement; bump: HTMLCanvasElement }>()
const surfaceScale: Record<Surface, number> = {
  gravel: 0.46, turf: 0.44, plaster: 1, weathered: 3.4, cement: 1.6, paver: 0.55,
}

function randomWithSeed(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function canvasAt(size: number) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  return canvas
}

function makeSwatch(surface: Surface) {
  const existing = swatches.get(surface)
  if (existing) return existing

  const size = surface === 'gravel' || surface === 'turf' ? 512 : 256
  const color = canvasAt(size)
  const bump = canvasAt(size)
  const flat = color.getContext('2d')!
  const rough = bump.getContext('2d')!
  const random = randomWithSeed(1700 + surface.length)
  flat.fillStyle = surface === 'turf' ? '#354726' : surface === 'gravel' ? '#555f64' : '#efeeeb'
  flat.fillRect(0, 0, size, size)
  rough.fillStyle = '#777'
  rough.fillRect(0, 0, size, size)

  if (surface === 'gravel') {
    const stride = 12
    for (let y = -stride; y < size + stride; y += stride) {
      for (let x = -stride; x < size + stride; x += stride) {
        const px = x + random() * stride
        const py = y + random() * stride
        const radius = 2.7 + random() * 5.1
        const hue = Math.round(105 + random() * 89)
        const relief = Math.round(152 + random() * 94)
        const start = random() * Math.PI * 2
        const sides = 3 + Math.floor(random() * 4)
        const vertices: [number, number][] = Array.from({ length: sides }, (_, index) => {
          const theta = start + index * Math.PI * 2 / sides
          const span = radius * (0.66 + random() * 0.53)
          return [px + Math.cos(theta) * span, py + Math.sin(theta) * span]
        })
        for (const [context, fill] of [[flat, `rgb(${hue - 10},${hue - 3},${hue + 3})`], [rough, `rgb(${relief},${relief},${relief})`]] as const) {
          context.fillStyle = fill
          context.beginPath()
          vertices.forEach(([vx, vy], index) => index === 0 ? context.moveTo(vx, vy) : context.lineTo(vx, vy))
          context.closePath()
          context.fill()
        }
      }
    }
  } else if (surface === 'turf') {
    for (let i = 0; i < 33000; i++) {
      const x = random() * size
      const y = random() * size
      const tone = Math.floor(51 + random() * 67)
      const fiberLength = 1 + random() * 6
      const fiberAngle = (random() - 0.36) * 5
      flat.strokeStyle = `rgba(${Math.round(tone * 0.78)},${tone},${Math.round(tone * 0.49)},0.78)`
      rough.strokeStyle = `rgb(${tone + 95},${tone + 95},${tone + 95})`
      for (const context of [flat, rough]) {
        context.beginPath()
        context.moveTo(x, y)
        context.lineTo(x + fiberAngle, y + fiberLength)
        context.stroke()
      }
    }
  } else {
    for (let i = 0; i < 18000; i++) {
      const x = random() * size
      const y = random() * size
      const tint = Math.floor(162 + random() * 75)
      const radius = random() * 1.7 + 0.35
      flat.fillStyle = `rgba(${tint},${tint},${tint - 3},${surface === 'plaster' ? 0.21 : 0.45})`
      flat.fillRect(x, y, radius, radius)
      rough.fillStyle = `rgb(${tint},${tint},${tint})`
      rough.fillRect(x, y, radius, radius)
    }
    if (surface === 'weathered' || surface === 'cement') {
      for (let i = 0; i < 285; i++) {
        const x = random() * size
        const y = random() > 0.7 ? random() * size : random() * size * 0.25
        const span = random() * 25 + 4
        const length = random() * 60 + 5
        const stain = flat.createRadialGradient(x, y, 0, x, y, span)
        stain.addColorStop(0, `rgba(48,55,42,${(surface === 'weathered' ? 0.24 : 0.30) * random()})`)
        stain.addColorStop(1, 'rgba(48,55,42,0)')
        flat.fillStyle = stain
        flat.fillRect(x - span, y - span, span * 2, span * 2)
        flat.fillStyle = 'rgba(72,74,63,0.055)'
        flat.fillRect(x, y, Math.max(1, span * 0.13), length)
      }
    }
  }
  const swatch = { color, bump }
  swatches.set(surface, swatch)
  return swatch
}

function textureFrom(canvas: HTMLCanvasElement, color: boolean) {
  const texture = new THREE.CanvasTexture(canvas)
  if (color) texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.anisotropy = 8
  return texture
}

export function turfFibers() {
  return textureFrom(makeSwatch('turf').bump, false)
}

function metricBox(width: number, height: number, depth: number, scale?: number) {
  const box = new THREE.BoxGeometry(width, height, depth)
  if (!scale) return box
  const uv = box.getAttribute('uv')
  const stretches = [[depth, height], [depth, height], [width, depth], [width, depth], [width, height], [width, height]]
  for (const [face, [u, v]] of stretches.entries()) {
    for (let point = 0; point < 4; point++) {
      const index = face * 4 + point
      uv.setXY(index, uv.getX(index) * u / scale, uv.getY(index) * v / scale)
    }
  }
  return box
}

function lampLight(parent: THREE.Object3D, x: number, y: number, z: number, power: number) {
  const lamp = new THREE.PointLight('#ffd3a0', power, 8, 2)
  lamp.position.set(x, y, z)
  parent.add(lamp)
}

export function createWorld(scene: THREE.Scene, options: SceneOptions, photos: PhotoMaterials | null): () => void {
  const { geometry, items, before, night, lights, pebbles, warmWalls, whitePillars } = options
  const { width, depth } = patioConfig.patio
  const {
    backWallHeight, leftWallHeight, rightWallHeight, wallThickness, leftPassageWidth, rightPassageWidth,
    leftPassageLength, rightPassageLength, doorX, doorWidth, doorHeight, houseHeight, pillarWidth,
  } = geometry
  const left = leftPassageWidth
  const right = width - rightPassageWidth
  const houseWidth = right - left
  const houseX = (left + right) / 2
  const houseDepth = Math.max(leftPassageLength, rightPassageLength) + 0.28
  const register = getAccessZones(geometry).find(zone => zone.id === 'drain')!

  const world = new THREE.Group()
  world.name = 'Patio y arquitectura'
  // El plano mira hacia +z en los datos; Three mira hacia -Z con +X a la derecha.
  world.scale.z = -1
  const previousBackground = scene.background
  scene.background = new THREE.Color(night ? '#3e4657' : '#d1dbe0')
  scene.environment = photos?.sky ?? null
  scene.environmentIntensity = night ? 0.10 : 0.66
  if (photos?.sky && !night) {
    scene.background = photos.sky
    scene.backgroundIntensity = 0.71
    scene.backgroundBlurriness = 0.04
  }
  scene.add(world)

  const materialSet = new Set<THREE.Material>()
  const textureSet = new Set<THREE.Texture>()
  const surfaceMaterials = new Map<THREE.Material, Surface>()
  const swatchTextures = new Map<Surface, { map: THREE.Texture; bumpMap: THREE.Texture }>()
  const material = (color: THREE.ColorRepresentation, surface?: Surface, extra: THREE.MeshStandardMaterialParameters = {}) => {
    const scan = surface === 'gravel' || surface === 'plaster' ? photos?.[surface] : null
    let maps = surface && swatchTextures.get(surface)
    if (surface && !maps && !scan) {
      const swatch = makeSwatch(surface)
      maps = { map: textureFrom(swatch.color, true), bumpMap: textureFrom(swatch.bump, false) }
      textureSet.add(maps.map).add(maps.bumpMap)
      swatchTextures.set(surface, maps)
    }
    const value = new THREE.MeshStandardMaterial({ color, roughness: 0.87, roughnessMap: maps ? maps.bumpMap : null, ...maps, ...scan, ...extra })
    if (scan) value.normalScale.setScalar(surface === 'gravel' ? 0.8 : 0.19)
    materialSet.add(value)
    if (surface) surfaceMaterials.set(value, surface)
    return value
  }
  const place = (mesh: THREE.Mesh, x: number, y: number, z: number, parent = world, shadow = true) => {
    mesh.position.set(x, y, z)
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, parent = world, shadow = true) => {
    const surface = surfaceMaterials.get(mat)
    return place(new THREE.Mesh(metricBox(w, h, d, surface && surfaceScale[surface]), mat), x, y, z, parent, shadow)
  }
  const cylinder = (r1: number, r2: number, h: number, x: number, y: number, z: number, mat: THREE.Material, parent = world, segments = 12) =>
    place(new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, segments), mat), x, y, z, parent)

  const sky = new THREE.HemisphereLight(night ? '#c2d3f0' : '#f7fbff', night ? '#303632' : '#b5a99c', night ? 0.69 : (photos?.sky ? 0.84 : 1.9))
  world.add(sky)
  if (!night) {
    const sun = new THREE.DirectionalLight('#fff9ec', 2)
    sun.position.set(2, 10, 13)
    sun.target.position.set(width / 2, 0, depth / 2)
    sun.castShadow = true
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.5, far: 30 })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.mapSize.setScalar(options.compact?512:1536)
    sun.shadow.normalBias = 0.027
    sun.shadow.bias = -0.0002
    world.add(sun, sun.target)
  }

  const gravel = material('#959ea6', 'gravel', { bumpScale: 0.014, roughness: 1 })
  const edgeGravel = material('#cfd5d4', 'gravel', { bumpScale: 0.011 })
  const house = material('#e8e6df', 'plaster', { bumpScale: 0.005 })
  const gray = material('#898a83', 'cement', { bumpScale: 0.018 })
  const wallWhite = warmWalls ? '#eee6d6' : patioConfig.materials.walls.previewHex
  const stucco = material(before ? '#e9e7db' : wallWhite, before ? 'weathered' : 'plaster', { bumpScale: before ? 0.011 : 0.006 })
  stucco.normalScale.setScalar(before?.19:.52)
  const paintedPillar = before ? stucco : material(whitePillars ? wallWhite : patioConfig.materials.pillars.previewHex, 'plaster', { bumpScale: 0.005 })
  const coping = material(before ? '#d3d0c3' : wallWhite, 'plaster', { bumpScale: 0.004 })
  const lowerWall = material(before ? '#adad9d' : '#deded7', before ? 'weathered' : 'plaster', { bumpScale: 0.006 })
  const metal = material('#3e4545', undefined, { metalness: 0.32, roughness: 0.48 })
  const sill = material('#d5d2c8', 'plaster')
  const glass = material('#758987', undefined, { metalness: 0.70, roughness: 0.13 })
  const glassSecondary = material('#34414b', undefined, { metalness: 0.38, roughness: 0.28 })
  const curtainedGlass = material('#d6d8d2', undefined, {
    map: photos?.curtain ?? null, metalness: 0.23, roughness: 0.43,
  })
  const roof = material('#737774', 'paver', { metalness: 0.24, roughness: 0.76, bumpScale: 0.004 })
  const turf = material('#ffffff', 'turf', { bumpScale: 0.017, roughness: 0.93 })
  const turfEdge = material('#35482c')
  const slab = material('#bcbcba', 'paver', { bumpScale: 0.014, roughness: 0.94 })
  const slabEdge = material('#a5a5a1', 'paver', { bumpScale: 0.012 })
  const soil = material('#433b2d', 'cement', { bumpScale: 0.04 })
  const fixture = material('#d9d6cb', undefined, { roughness: 0.54 })
  const backdrop = material(night ? '#4c5150' : '#b1b2a7')
  box(160, 0.09, 160, width / 2, -0.19, depth / 2, backdrop, world, false)
  box(width, 0.12, depth, width / 2, -0.06, depth / 2, gravel, world, false)
  box(left, 0.12, leftPassageLength, left / 2, -0.06, -leftPassageLength / 2, edgeGravel, world, false)
  box(rightPassageWidth, 0.12, rightPassageLength, (right + width) / 2, -0.06, -rightPassageLength / 2, edgeGravel, world, false)

  if (!options.editableWalls) {
    box(width, backWallHeight, wallThickness, width / 2, backWallHeight / 2, depth + wallThickness / 2, stucco)
    box(width, 0.065, wallThickness * 1.12, width / 2, backWallHeight + 0.032, depth + wallThickness / 2, coping)
    box(width, 0.13, 0.045, width / 2, 0.067, depth - 0.018, lowerWall, world, false)
    for (const x of [pillarWidth / 2, geometry.backPillarLeftX, geometry.backPillarRightX, width - pillarWidth / 2]) {
      box(pillarWidth, backWallHeight + 0.035, wallThickness * 1.5, x, (backWallHeight + 0.035) / 2, depth + wallThickness * 0.11, paintedPillar)
    }

    const sideWall = (x: number, height: number, passage: number, extended: boolean) => {
      const span = depth + passage
      const center = (depth - passage) / 2
      const inner = x === 0 ? 1 : -1
      const baseHeight = extended ? Math.min(backWallHeight * 0.89, height * 0.76) : height
      const grayEnd = THREE.MathUtils.clamp(geometry.leftGrayWallEndZ, -passage + 0.05, depth - 0.05)
      box(wallThickness, baseHeight, span, x - inner * wallThickness / 2, baseHeight / 2, center, stucco)
      if (extended) {
        const rise = height - baseHeight
        box(wallThickness, rise, grayEnd + passage, x - inner * wallThickness / 2, baseHeight + rise / 2, (grayEnd - passage) / 2, before ? gray : stucco)
        box(wallThickness * 1.08, 0.055, grayEnd + passage, x - inner * wallThickness / 2, height + 0.027, (grayEnd - passage) / 2, before ? gray : coping)
        box(wallThickness * 1.12, 0.056, depth - grayEnd, x - inner * wallThickness / 2, baseHeight + 0.028, (depth + grayEnd) / 2, coping)
      } else {
        box(wallThickness * 1.12, 0.056, span, x - inner * wallThickness / 2, height + 0.028, center, coping)
      }
      box(0.05, 0.13, span, x + inner * 0.023, 0.065, center, lowerWall, world, false)
      for (const z of [0.7, depth * 0.53, -passage * 0.52]) {
        const top = extended && z <= grayEnd ? baseHeight : height
        box(wallThickness * 1.5, top, pillarWidth, x - inner * wallThickness * 0.13, top / 2, z, paintedPillar)
      }
    }
    sideWall(0, leftWallHeight, leftPassageLength, true)
    sideWall(width, rightWallHeight, rightPassageLength, false)
  }

  const glazing = (group: THREE.Group, center: number, base: number, w: number, h: number, style: 'slider' | 'window' | 'bars') => {
    const rail = style === 'slider' ? 0.064 : 0.052
    box(w + 0.105, h + 0.108, 0.045, center, base + h / 2, 0.018, sill, group)
    box(w, h, 0.046, center, base + h / 2, 0.041, glassSecondary, group)
    box(w * 0.48, h - 0.075, 0.014, center - w * 0.23, base + h / 2, 0.067, style === 'slider' && photos?.curtain ? curtainedGlass : glass, group, false)
    box(w, rail, 0.067, center, base + h - rail * 0.5, 0.068, metal, group)
    box(w, rail, 0.067, center, base + rail * 0.5, 0.068, metal, group)
    for (const x of [center - (w - rail) / 2, center, center + (w - rail) / 2]) {
      box(rail, h - rail * 1.2, 0.064, x, base + h / 2, 0.067, metal, group)
    }
    box(w + 0.17, 0.065, 0.145, center, base - 0.042, 0.055, sill, group)
    if (style === 'bars') {
      for (let band = 1; band < 9; band++) {
        box(w - rail * 2, 0.018, 0.022, center, base + h * band / 9, 0.104, metal, group, false)
      }
    }
    if (style === 'slider') {
      box(0.023, 0.21, 0.033, center + rail * 0.75, base + h * 0.48, 0.107, sill, group, false)
    }
  }
  if (!options.editableWalls) {
    box(houseWidth, houseHeight, houseDepth, houseX, houseHeight / 2, -houseDepth / 2, house)
    const facade = new THREE.Group()
    world.add(facade)
    glazing(facade, doorX, 0.08, doorWidth, doorHeight, 'slider')
    glazing(facade, geometry.lowerWindowX, geometry.lowerWindowSill, geometry.lowerWindowWidth, geometry.lowerWindowHeight, 'window')
    glazing(facade, geometry.upperWindowLeftX, geometry.upperWindowSill, geometry.upperWindowWidth, geometry.upperWindowHeight, 'window')
    glazing(facade, geometry.upperWindowRightX, geometry.upperWindowSill, geometry.upperWindowWidth, geometry.upperWindowHeight, 'bars')
    box(doorWidth + 0.19, 0.048, 0.24, doorX, 0.024, 0.095, sill)
  }

  const sheet = (w: number, d: number, x: number, y: number, z: number, slope: number) => {
    const meshGeometry = new THREE.PlaneGeometry(w, d, Math.ceil(w / 0.043), 1)
    meshGeometry.rotateX(-Math.PI / 2)
    const positions = meshGeometry.getAttribute('position')
    for (let index = 0; index < positions.count; index++) {
      positions.setY(index, Math.sin(positions.getX(index) * 60) * 0.026 + positions.getZ(index) * slope)
    }
    meshGeometry.computeVertexNormals()
    roof.side = THREE.DoubleSide
    place(new THREE.Mesh(meshGeometry, roof), x, y, z)
    box(w, 0.08, 0.068, x, y + slope * d / 2 - 0.033, z + d / 2, roof)
  }
  sheet(houseWidth + 0.25, houseDepth + 0.25, houseX, houseHeight + 0.29, -houseDepth / 2, -0.053)
  box(houseWidth, 0.13, houseDepth, houseX, houseHeight + 0.064, -houseDepth / 2, house)
  box(houseWidth + 0.13, 0.08, 0.14, houseX, houseHeight + 0.06, 0.045, sill)

  const lampX = (doorX + geometry.lowerWindowX) / 2
  const lampY = Math.min(doorHeight + 0.38, geometry.upperWindowSill - 0.3)
  const glow = material('#fff1d8', undefined, { emissive: '#ffe4b2', emissiveIntensity: night ? 1.1 : 0 })
  if (!options.editableFixtures) {
    box(0.13, 0.21, 0.052, lampX, lampY, 0.035, metal)
    box(0.093, 0.147, 0.091, lampX, lampY, 0.088, glow)
  }
  const cable = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, radius: number, mat: THREE.Material, parent = world) => {
    const a = new THREE.Vector3(x1, y1, z1)
    const b = new THREE.Vector3(x2, y2, z2)
    const vector = b.sub(a)
    const middle = a.addScaledVector(vector, 0.5)
    const mesh = cylinder(radius, radius, vector.length(), middle.x, middle.y, middle.z, mat, parent, 6)
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vector.normalize())
    return mesh
  }
  cable(left, lampY + 0.24, 0.025, right, lampY + 0.48, 0.025, 0.007, metal)
  cable(left, houseHeight - 0.68, 0.031, right, houseHeight - 0.99, 0.031, 0.009, metal)
  if (night) lampLight(world, lampX, lampY - 0.1, 0.46, 50)

  if (!options.editableWalls) {
    const sideDoor = new THREE.Group()
    sideDoor.position.set(left, 0, -Math.min(leftPassageLength * 0.51, 2.1))
    sideDoor.rotation.y = -Math.PI / 2
    world.add(sideDoor)
    glazing(sideDoor, 0, 0.11, 0.78, 2.01, 'window')
  }

  const covered = Math.min(geometry.laundryLength, leftPassageLength * 0.65)
  const laundryZ = -leftPassageLength + covered / 2
  if (!options.editableFixtures) {
  const acZ = -0.37
  const acY = houseHeight * 0.69
  box(0.34, 0.43, width * 0.089, left - 0.14, acY, acZ, fixture)
  const vent = cylinder(0.14, 0.14, 0.013, left - 0.318, acY, acZ + 0.11, metal)
  vent.rotation.z = Math.PI / 2
  for (let band = -2; band <= 2; band++) box(0.016, 0.019, 0.19, left - 0.332, acY + band * 0.043, acZ + 0.11, fixture, world, false)
  for (const dz of [-0.24, 0.19]) box(0.31, 0.037, 0.029, left - 0.13, acY - 0.235, acZ + dz, metal)
  cable(left - 0.027, acY - 0.23, acZ - 0.2, left - 0.03, 0.53, acZ - 0.2, 0.014, metal)

  const laundryRoofY = Math.min(Math.max(leftWallHeight + 0.16, 2.16), 2.86)
  const washX = left * 0.52
  const washZ = -leftPassageLength + 0.41
  const laundryCement = material('#a6a69c', 'cement', { bumpScale: 0.036 })
  const washCover = material('#8a786b', 'plaster', { bumpScale: 0.018 })
  box(left - 0.05, 0.05, covered, left / 2, 0.015, laundryZ, laundryCement, world, false)
  box(left + 0.035, laundryRoofY - 0.06, 0.09, left / 2, (laundryRoofY - 0.06) / 2, -leftPassageLength - 0.025, laundryCement)
  sheet(left + 0.09, covered, left / 2, laundryRoofY, laundryZ, -0.065)
  box(left * 0.7, 1.01, 0.65, washX, 0.51, washZ, washCover)
  box(left * 0.75, 0.064, 0.69, washX, 1.035, washZ, washCover)
  box(0.035, laundryRoofY, 0.035, 0.098, laundryRoofY / 2, laundryZ + covered / 2 - 0.09, metal)
  const basinW = Math.min(left * 0.52, 0.53)
  const basinX = left - basinW / 2 - 0.035
  const basinZ = laundryZ + covered * 0.27
  box(basinW, 0.12, 0.61, basinX, 0.73, basinZ, laundryCement)
  for (const offset of [-1, 1]) {
    box(0.048, 0.17, 0.61, basinX + offset * (basinW / 2 - 0.024), 0.814, basinZ, fixture)
    box(basinW - 0.08, 0.17, 0.05, basinX, 0.814, basinZ + offset * 0.28, fixture)
  }
  box(0.09, 0.72, 0.4, basinX + basinW * 0.32, 0.36, basinZ, laundryCement)
  cable(left - 0.105, 0.86, basinZ, left - 0.105, 1.13, basinZ, 0.017, metal)
  cable(left - 0.105, 1.13, basinZ, basinX, 1.13, basinZ, 0.017, metal)
  box(register.width, 0.038, register.depth, register.x, 0.022, register.z, laundryCement)
  box(register.width - 0.08, 0.009, register.depth - 0.1, register.x, 0.045, register.z, gray, world, false)
  box(0.09, 0.01, 0.024, register.x, 0.052, register.z - 0.1, metal, world, false)
  }
  if (night) lampLight(world, left - 0.16, 1.95, laundryZ + covered * 0.26, 7)

  // Siluetas vecinas discretas detrás de la barda, sin reaprovechar los renders archivados.
  const neighbors = [
    { x: -1.25, z: depth + 5.8, w: 3.25, h: 4.65, tint: '#dad7cf' },
    { x: 2.03, z: depth + 6.4, w: 2.7, h: 4.81, tint: '#dedbd5' },
    { x: 4.9, z: depth + 6.1, w: 2.57, h: 4.54, tint: '#cecac2' },
    { x: 8.05, z: depth + 6.25, w: 3.17, h: 5.02, tint: '#e0ded8' },
    { x: -2.55, z: 0.1, w: 2.35, h: 4.43, tint: '#cbc7bc' },
  ]
  for (const [index, neighbor] of neighbors.entries()) {
    const mat = material(neighbor.tint)
    box(neighbor.w, neighbor.h, 3.0, neighbor.x, neighbor.h / 2, neighbor.z, mat, world, false)
    if (index % 2 === 0) box(neighbor.w * 0.7, 0.1, 0.31, neighbor.x, neighbor.h * 0.46, neighbor.z - 1.52, roof, world, false)
    for (const offset of [-0.23, 0.21]) {
      const center = neighbor.x + neighbor.w * offset
      box(neighbor.w * 0.2, 0.63, 0.042, center, neighbor.h * 0.73, neighbor.z - 1.515, glass, world, false)
      box(0.028, 0.63, 0.043, center, neighbor.h * 0.73, neighbor.z - 1.525, metal, world, false)
    }
  }

  const leafGeometry = new THREE.BufferGeometry()
  const leafPositions: number[] = []
  const leafColors: number[] = []
  const leafIndices: number[] = []
  for (let section = 0; section <= 8; section++) {
    const t = section / 8
    const curve = Math.sin(Math.PI * t)
    const halfWidth = Math.pow(curve, 0.84) * 0.128
    const bend = 0.13 * t * t
    leafPositions.push(-halfWidth, t, bend, 0, t, bend + 0.036 * curve, halfWidth, t, bend)
    leafColors.push(0.63, 0.7, 0.58, 1, 1, 0.91, 0.74, 0.79, 0.64)
    if (section < 8) {
      const j = section * 3
      leafIndices.push(j, j+3, j+1, j+1, j+3, j+4, j+1, j+4, j+2, j+2, j+4, j+5)
    }
  }
  leafGeometry.setAttribute('position', new THREE.Float32BufferAttribute(leafPositions, 3))
  leafGeometry.setAttribute('color', new THREE.Float32BufferAttribute(leafColors, 3))
  leafGeometry.setIndex(leafIndices)
  leafGeometry.computeVertexNormals()
  const green = material('#ffffff', undefined, { side: THREE.DoubleSide, vertexColors: true, roughness: 0.7 })
  const wood = material('#6c6450', 'cement')
  const pots = ['#8d5c46', '#705a49', '#ae9d8b', '#534933'].map(color => material(before || !options.paintedPots ? color : patioConfig.materials.pots.previewHex, 'paver', { bumpScale: 0.018 }))
  const matrix = new THREE.Object3D()
  const leafColor = new THREE.Color()
  const setLeaf = (mesh: THREE.InstancedMesh, index: number, x: number, y: number, z: number, lean: number, angle: number, size: number, hue: number) => {
    matrix.position.set(x, y, z)
    matrix.rotation.set(lean, angle, 0, 'YXZ')
    matrix.scale.setScalar(size)
    matrix.updateMatrix()
    mesh.setMatrixAt(index, matrix.matrix)
    mesh.setColorAt(index, leafColor.setHSL(0.202 + hue * 0.09, 0.38 + hue * 0.20, 0.073 + hue * 0.13))
  }
  const foliage = (group: THREE.Group, diameter: number, seed: number, form: 'laurel' | 'rosette' | 'cactus') => {
    const plantHeight = diameter * (form === 'laurel' ? 3.25 : form === 'cactus' ? 2.03 : 1.5)
    const crown = diameter * (form === 'rosette' ? 0.59 : 0.49)
    const p = randomWithSeed(seed * 379 + 73)
    const potHeight = diameter * 0.74
    const pot = pots[seed % pots.length]
    const profile = [[0.31,0], [0.344,0.025], [0.358,0.1], [0.42,0.51], [0.462,0.84],
      [0.47,0.89], [0.49,0.9], [0.499,0.94], [0.493,0.985], [0.479,1.00], [0.448,0.987], [0.431,0.92]]
    const vessel = new THREE.LatheGeometry(profile.map(([r,h]) => new THREE.Vector2(r*diameter,h*potHeight)), 48)
    place(new THREE.Mesh(vessel, pot), 0, 0, 0, group)
    cylinder(diameter * 0.435, diameter * 0.435, 0.012, 0, potHeight * 0.99, 0, soil, group, 16)

    if (form === 'cactus') {
      const cactus = material('#598050', undefined, { roughness: 0.83 })
      const padSphere = new THREE.SphereGeometry(1, 24, 17)
      const cactusPads = new THREE.InstancedMesh(padSphere, cactus, 13)
      for (let i = 0; i < 13; i++) {
        const side = i < 5 ? 0 : i < 9 ? -1 : 1
        const tier = i < 5 ? i : (i - 5) % 4
        const y = potHeight + plantHeight * (0.07 + tier * 0.16 + (side === 0 ? 0 : 0.12))
        const x = side * plantHeight * (0.13 + tier * 0.073)
        matrix.position.set(x, y, p() * 0.13 - 0.065)
        matrix.rotation.set(p() * 0.75, p() * Math.PI, side * -0.32)
        matrix.scale.set(diameter * 0.18, diameter * (0.22 + p() * 0.1), diameter * 0.055)
        matrix.updateMatrix()
        cactusPads.setMatrixAt(i, matrix.matrix)
        cactusPads.setColorAt(i, new THREE.Color().setHSL(0.24 + p() * 0.07, 0.33, 0.60 + p() * 0.23))
      }
      cactusPads.castShadow = true
      cactusPads.receiveShadow = true
      group.add(cactusPads)
      return
    }

    const count = form === 'laurel' ? 440 : 58
    const leaves = new THREE.InstancedMesh(leafGeometry, green, count)
    leaves.castShadow = true
    leaves.receiveShadow = true
    if (form === 'laurel') {
      const branches = 10
      for (let branch = 0; branch < branches; branch++) {
        const bearing = (branch + p() * 0.55) * Math.PI * 2 / branches
        const radius = crown * (0.32 + p() * 0.83)
        const top = plantHeight * (0.55 + p() * 0.45)
        const x = Math.cos(bearing) * radius
        const z = Math.sin(bearing) * radius
        const joint = potHeight + top * 0.40
        cable(0, potHeight, 0, x * 0.32, joint, z * 0.32, diameter * 0.012, wood, group)
        cable(x * 0.32, joint, z * 0.32, x, potHeight + top, z, diameter * 0.007, wood, group)
        for (let i = branch; i < count; i += branches) {
          const t = p()
          const angle = p() * Math.PI * 2
          const reach = p() * crown * (0.16 + 0.36 * Math.sin(Math.PI*t))
          const position = 0.32 + 0.68 * t
          setLeaf(leaves, i, x * position + Math.cos(angle) * reach, joint + top * 0.60 * t,
            z * position + Math.sin(angle) * reach, 0.64 + p() * 1.5, angle,
            diameter * (0.21 + p() * 0.25), p())
        }
      }
    } else {
      for (let i = 0; i < count; i++) {
        const angle = p() * Math.PI * 2
        const radius = p() * crown * 0.42
        setLeaf(leaves, i, Math.cos(angle) * radius, potHeight + p() * 0.2 * plantHeight,
          Math.sin(angle) * radius, 0.45 + p() * 0.94, angle, diameter * (0.68 + p() * 0.48), p())
      }
    }
    group.add(leaves)
  }

  const frameColor = options.finish==='Grafito'?'#505450':options.finish==='Arena'?'#b5a487':'#526b52'
  const tableTop = material(options.cloth==='Terracota'?'#b85f42':options.cloth==='Lino crudo'?'#eee2c9':'#8da88d', 'plaster', { roughness: 0.97 })
  const tableFeet = material(frameColor)
  let potIndex = 0
  const entities=new Map<string,THREE.Group>()
  for (const source of items) {
    const scale=source.scale??1
    const item={...source,width:source.width/scale,depth:source.depth/scale}
    const entity = new THREE.Group()
    entity.name="piece/"+item.id
    entities.set(item.id,entity)
    entity.scale.setScalar(scale)
    entity.position.set(item.x, 0, item.z)
    entity.rotation.y = item.rotation ?? 0
    world.add(entity)
    if (item.asset) {
      const {height,parts}=item.asset
      for(const part of parts){
        const [w,h,d]=part.size.map((n,i)=>n*[item.width,height,item.depth][i])
        const [x,y,z]=part.at.map((n,i)=>n*[item.width,height,item.depth][i])
        const mat=material(part.color)
        if(part.shape==='box'){ box(w,h,d,x,y,z,mat,entity);continue }
        const geo=part.shape==='sphere'?new THREE.SphereGeometry(.5,16,12):new THREE.CylinderGeometry(.5,.5,1,16)
        const mesh=place(new THREE.Mesh(geo,mat),x,y,z,entity)
        mesh.scale.set(w,h,d)
      }
    } else if (item.kind === 'turf') {
      box(item.width, 0.016, item.depth, 0, 0.008, 0, turfEdge, entity, false)
      box(item.width - 0.011, 0.007, item.depth - 0.01, 0, 0.02, 0, turf, entity, false)
    } else if (item.kind === 'paver') {
      const height = patioConfig.pavers.height
      box(item.width, height - 0.009, item.depth, 0, height / 2 - 0.019, 0, slabEdge, entity)
      box(item.width - 0.009, 0.009, item.depth - 0.009, 0, height - 0.019, 0, slab, entity)
    } else if (item.kind === 'table') {
      const tableHeight = 0.75
      const cloth = new THREE.PlaneGeometry(1, 1, 54, 40)
      const vertex = cloth.getAttribute('position')
      for (let i = 0; i < vertex.count; i++) {
        const u = vertex.getX(i) * (item.width + 0.4)
        const v = vertex.getY(i) * (item.depth + 0.4)
        const x = THREE.MathUtils.clamp(u, -item.width/2, item.width/2)
        const z = THREE.MathUtils.clamp(v, -item.depth/2, item.depth/2)
        const drop = Math.hypot(u-x, v-z)
        const fold = drop * (0.15 + 0.10 * Math.sin(34*x+29*z))
        vertex.setXYZ(i, x + Math.sign(u-x)*fold, tableHeight-drop + 0.002*Math.sin(23*u+4*v), z + Math.sign(v-z)*fold)
      }
      cloth.computeVertexNormals()
      tableTop.side = THREE.DoubleSide
      if(options.cloth==='Sin mantel') { cloth.dispose(); box(item.width,.045,item.depth,0,tableHeight,0,tableFeet,entity) }
      else place(new THREE.Mesh(cloth,tableTop),0,0,0,entity)
      for (const x of [-1, 1]) {
        for (const z of [-1, 1]) box(0.049, tableHeight, 0.049, x * (item.width / 2 - 0.093), tableHeight / 2, z * (item.depth / 2 - 0.093), tableFeet, entity)
      }
    } else if(item.kind==='pot') {
      const description = `${item.id} ${item.label ?? ''}`.toLowerCase()
      const form = description.includes('cactus') ? 'cactus' : /roseta|cinta|ornamental/.test(description) ? 'rosette' : 'laurel'
      foliage(entity, Math.max(0.2, Math.min(item.width, item.depth)), potIndex++, form)
    }
  }

  if (options.originalFloor) {
    const patches = [[1.35, 3.15, 0.72], [2.6, 4.04, 0.65], [3.26, 3.55, 0.53], [0.36, depth - 0.42, 0.78], [width - 0.33, depth - 0.43, 0.54], [5.23, 3.01, 0.61], [5.65, 3.58, 0.47]]
    const p = randomWithSeed(810)
    const stainCanvas = canvasAt(96)
    const stainContext = stainCanvas.getContext('2d')!
    for (let speck = 0; speck < 85; speck++) {
      const angle = p() * Math.PI * 2
      const spread = p() * 32
      const x = 48 + Math.cos(angle) * spread
      const y = 48 + Math.sin(angle) * spread
      const radius = 3 + p() * 13
      const fade = stainContext.createRadialGradient(x, y, 0, x, y, radius)
      fade.addColorStop(0, 'rgba(87,96,58,0.13)')
      fade.addColorStop(1, 'transparent')
      stainContext.fillStyle = fade
      stainContext.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    }
    const stainTexture = textureFrom(stainCanvas, true)
    textureSet.add(stainTexture)
    const stainMat = material('#ffffff', undefined, { map: stainTexture, transparent: true, depthWrite: false, opacity: 0.78 })
    const weeds = new THREE.InstancedMesh(leafGeometry, green, patches.length * 83)
    for (const [index, [x, z, radius]] of patches.entries()) {
      const stain = new THREE.PlaneGeometry(radius * 2, radius * 1.5)
      stain.rotateX(-Math.PI / 2)
      place(new THREE.Mesh(stain, stainMat), x, 0.001, z, world, false)
      for (let blade = 0; blade < 83; blade++) {
        const angle = p() * Math.PI * 2
        const spread = Math.sqrt(p()) * radius
        setLeaf(weeds, index * 83 + blade, x + Math.cos(angle) * spread * 0.86, 0.004,
          z + Math.sin(angle) * spread * 0.57, 0.5 + p() * 1.25, angle, 0.018 + p() * 0.084, p())
      }
    }
    weeds.receiveShadow = true
    world.add(weeds)
  }

  const bed=items.find(i=>i.kind==='bed')
  if (!before && pebbles && bed) {
    const holder=entities.get(bed.id)!
    const bedWidth=bed.width/(bed.scale??1), bedDepth=bed.depth/(bed.scale??1)
    const stone=gardenStones[bed.garden?.stone??'marble']
    const thickness=bed.garden?.thickness??.055
    const radius=Math.min(stone.radius,thickness*.65,bedWidth*.22,bedDepth*.22)
    const baseHeight=Math.max(.0001,thickness-radius*.9)
    if(bed.border && bed.border!=='Sin borde'){
      const blocks=bed.border==='Bloques bajos'
      const parts=blocks?19:1
      const length=(bedWidth-.1)/parts
      const borderMaterial=material(blocks?'#989893':'#bcbcb7','cement')
      const height=blocks?.075:.05
      for(let i=0;i<parts;i++){
        box(length-(blocks?.006:0),height,.06,(i-(parts-1)/2)*length,height/2,-bedDepth/2-.03,borderMaterial,holder)
      }
    }
    const base=material(stone.color, 'plaster')
    box(bedWidth,baseHeight,bedDepth,0,baseHeight/2,0,base,holder)
    const pebbleMat = material(stone.color, undefined, { roughness: 0.96 })
    const stoneGeo = new THREE.IcosahedronGeometry(1, stone.rounded?2:0)
    const p = randomWithSeed(77)
    const stripWidth = bedDepth
    const stones = new THREE.InstancedMesh(stoneGeo, pebbleMat, Math.max(1,Math.min(options.compact?400:18000,Math.round(bedWidth*bedDepth/(radius*radius*2)))))
    for (let i = 0; i < stones.count; i++) {
      const size = radius*(.65+p()*.5)
      matrix.position.set((p()-.5)*Math.max(0,bedWidth-size*2.8), thickness-size*.6, (p()-.5)*Math.max(0,stripWidth-size*2.8))
      matrix.rotation.set(p() * 4, p() * 4, p() * 4)
      matrix.scale.set(size * (1 + p() * 0.49), size * 0.53, size * 0.84)
      matrix.updateMatrix()
      stones.setMatrixAt(i, matrix.matrix)
      stones.setColorAt(i, new THREE.Color().setRGB(0.76 + p() * 0.24, 0.76 + p() * 0.24, 0.75 + p() * 0.23))
    }
    stones.receiveShadow = true
    holder.add(stones)
  }
  if (!before && lights && options.lampType === 'Guirnalda de carámbanos') {
    const wire = material('#615243')
    const bulb = material('#fff1c9', undefined, {emissive:'#ffbb64', emissiveIntensity:night?4:0.12})
    const points: THREE.Vector3[] = []
    const wires: number[] = []
    const z = depth - Math.max(.14, pillarWidth * .45)
    const top = backWallHeight - .025
    const count = Math.round((width-.22)/.19)
    let previous = new THREE.Vector3(.07,top,z)
    const rand = randomWithSeed(190)
    for(let i=0;i<count;i++) {
      const x=.11+i*(width-.22)/(count-1)
      const y=top-.034*Math.abs(Math.sin(i*Math.PI/8))
      const length=.2+.2*rand()
      const shift=(rand()-.5)*.038
      wires.push(previous.x,previous.y,z,x,y,z, x,y,z,x+shift,y-length,z)
      previous.set(x,y,z)
      const drops=Math.ceil(length/.1)
      for(let j=1;j<=drops;j++) points.push(new THREE.Vector3(x+shift*j/drops,y-length*j/drops,z-.006))
    }
    const lineGeometry=new THREE.BufferGeometry()
    lineGeometry.setAttribute('position',new THREE.Float32BufferAttribute(wires,3))
    const lineMaterial=new THREE.LineBasicMaterial({color:wire.color})
    materialSet.add(lineMaterial)
    world.add(new THREE.LineSegments(lineGeometry,lineMaterial))
    const bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(.014,8,6),bulb,points.length)
    points.forEach((p,i)=>bulbs.setMatrixAt(i,new THREE.Matrix4().makeTranslation(p.x,p.y,p.z)))
    world.add(bulbs)
    if(night) {
      const halo=canvasAt(64), ctx=halo.getContext('2d')!
      const gradient=ctx.createRadialGradient(32,32,0,32,32,32)
      gradient.addColorStop(0,'rgba(255,220,158,.85)')
      gradient.addColorStop(.28,'rgba(255,183,90,.25)')
      gradient.addColorStop(1,'rgba(255,160,65,0)')
      ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64)
      const tex=new THREE.CanvasTexture(halo)
      textureSet.add(tex)
      const glowMaterial=new THREE.PointsMaterial({size:.095,map:tex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})
      materialSet.add(glowMaterial)
      world.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(points),glowMaterial))
      for(const fraction of [.16,.5,.84]) lampLight(world,width*fraction,top-.25,z-.19,3.5)
    }
  } else if (!before && lights) {
    for (const {x,z,id} of items.filter(i=>i.kind==='lamp')) {
      const holder=entities.get(id)!
      if(options.lampType==='Solar bidireccional') {
        const casing=material('#202222',undefined,{roughness:.62})
        const y=Math.min(1.40,backWallHeight-.52)
        box(.17,.23,.11,0,y,0,casing,holder)
        for(const side of [-1,1]) {
          box(.125,.012,.075,0,y+side*.118,-.008,glow,holder)
          if(night) {
            const beam=new THREE.SpotLight('#ffcd91',16,3.4,.57,.42,2)
            beam.position.set(0,y+side*.13,-.055)
            beam.target.position.set(0,y+side*.98,.16)
            holder.add(beam,beam.target)
          }
        }
        continue
      }
      const h=options.lampType==='Aplique'?1.45:options.lampType==='Baliza'?.48:.16
      box(0.09, options.lampType==='Aplique'?.18:h, 0.09, 0, options.lampType==='Aplique'?h-.09:h/2, 0, metal,holder)
      box(0.044, 0.036, 0.047, 0, h, 0, glow,holder)
      if (night && options.lampType==='Estaca') {
        const spot=new THREE.SpotLight('#ffce91',45,5,.56,.65,2)
        spot.position.set(0,h+.07,0)
        const dx=x-width/2, dz=z-depth/2
        spot.target.position.set(dx*.22,1.15,dz*.24)
        holder.add(spot,spot.target)
      } else if (night) lampLight(holder, Math.max(.23,Math.min(width-.23,x))-x, h+.09, Math.min(depth-.22,z)-z, 16)
    }
  }

  return () => {
    scene.remove(world)
    scene.environment = null
    scene.background = previousBackground
    const geometries = new Set<THREE.BufferGeometry>([leafGeometry])
    world.traverse(object => {
      if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments || object instanceof THREE.Points) geometries.add(object.geometry)
      if (object instanceof THREE.InstancedMesh) object.dispose()
      if (object instanceof THREE.DirectionalLight) object.shadow.dispose()
    })
    geometries.forEach(value => value.dispose())
    materialSet.forEach(value => value.dispose())
    textureSet.forEach(value => value.dispose())
  }
}
