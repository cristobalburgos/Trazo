// Conversión de modelos realistas: glTF 1K → GLB con texturas WebP y geometría Meshopt.
// Herramientas fuera del proyecto: npm i @gltf-transform/core@4 @gltf-transform/functions@4 @gltf-transform/extensions@4 meshoptimizer sharp
// Uso: node convert.mjs entrada.(gltf|glb) salida.glb [maxTex]
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, weld, resample, textureCompress, meshopt, simplify, flatten, join, getSceneVertexCount, VertexCountMethod } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
const [inp, out, max = '1024'] = process.argv.slice(2)
await MeshoptEncoder.ready; await MeshoptSimplifier.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const doc = await io.read(inp)
const before = doc.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((s, p) => s + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0)
const ops = [dedup(), prune(), weld()]
if (before > 120000) ops.push(simplify({ simplifier: MeshoptSimplifier, ratio: 120000 / before, error: 0.0008 }))
ops.push(
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [+max, +max], quality: 82 }),
  flatten(), join(), prune(), dedup(),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
)
await doc.transform(...ops)
const after = doc.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((s, p) => s + (p.getIndices()?.getCount() ?? 0) / 3, 0)
await io.write(out, doc)
console.log(out, Math.round(before), '→', Math.round(after), 'tri')
