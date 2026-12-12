// Ajustes tras convertir: cristal transparente en cuadros (--glass) y giro para que el frente mire a +Z (--rot=grados).
// node fix.mjs archivo.glb [--glass] [--rot=grados]
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
const [f, ...flags] = process.argv.slice(2)
await MeshoptDecoder.ready; await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
const doc = await io.read(f)
for (const fl of flags) {
  if (fl === '--glass') for (const m of doc.getRoot().listMaterials()) if (/glass/i.test(m.getName())) {
    m.setBaseColorTexture(null).setMetallicRoughnessTexture(null).setNormalTexture(null)
    m.setBaseColorFactor([1, 1, 1, 0.07]).setMetallicFactor(0).setRoughnessFactor(0.04).setAlphaMode('BLEND')
  }
  const rot = /^--rot=(-?\d+)$/.exec(fl)
  if (rot) {
    const a = (+rot[1] * Math.PI) / 180
    const scene = doc.getRoot().listScenes()[0]
    const wrap = doc.createNode('rotacion').setRotation([0, Math.sin(a / 2), 0, Math.cos(a / 2)])
    for (const n of scene.listChildren()) { scene.removeChild(n); wrap.addChild(n) }
    scene.addChild(wrap)
  }
}
await io.write(f, doc)
console.log('ok', f, flags.join(' '))
