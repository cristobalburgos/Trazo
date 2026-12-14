// node docs/tools/import-originals.mjs /ruta/Trazo_Catalogo_5000
import fs from 'node:fs'
import assert from 'node:assert/strict'
import path from 'node:path'
const folder = process.argv[2]
const read = (name) => JSON.parse(fs.readFileSync(path.join(folder, name + '.json')))
const bases = read('catalog'),
  variants = read('variants'),
  report = read('VALIDATION')
const existing = JSON.parse(fs.readFileSync('src/studio/collection.json'))
const groups = {
  'Sofás y sillones': 'sofa sillon puf',
  Mesas: 'mesa',
  Estanterías: 'estante librero repisa',
  Auxiliares: 'consola mueble velador aparador',
  'Armarios y cómodas': 'armario comoda',
  'De pie': 'lampara-arco lampara-halo',
  'De mesa': 'lampara-mesa-luna',
  Colgantes: 'colgante',
  'De pared': 'aplique',
  Camas: 'cama',
  'Sillas y bancos': 'silla taburete banca',
  Escritorios: 'escritorio',
  Escaleras: 'escalera',
  Puertas: 'puerta',
  Estructuras: 'pergola celosia',
  Pavimentos: 'losa',
  Macetas: 'maceta macetero',
  Sombrillas: 'sombrilla',
  'Muebles de cocina': 'isla despensero',
  Electrodomésticos: 'refrigerador horno lavadora',
  Lavabos: 'lavabo',
  Espejos: 'espejo',
  Duchas: 'mampara',
  'Objetos decorativos': 'libro jarron cuenco',
  Alfombras: 'alfombra',
}
const records = [],
  palettes = {},
  ids = new Set()
const index = new Map(variants.map((v) => [v.id, v]))
assert.equal(index.size, variants.length)
assert.equal(index.size, report.unique_configuration_ids)
assert.equal(bases.length, report.base_glb_parsed)
assert.equal(index.size, bases.length * 100)
const num = (i) => String(i + 1).padStart(2, '0')
for (const b of bases) {
  const { id, category, placement, materials, finish_family: family, variant_materials: targets } = b
  assert(/^[a-z0-9_-]{1,70}$/.test(id) && !ids.has(id) && !Object.hasOwn(existing, id))
  ids.add(id)
  assert.equal(b.model, 'models/' + id + '.glb')
  assert.equal(b.thumbnail, 'previews/' + id + '.png')
  assert.equal(b.upAxis, 'Y')
  const data = fs.readFileSync(path.join(folder, b.model))
  assert.equal(data.toString('ascii', 0, 4), 'glTF')
  assert.equal(data.length, b.bytes)
  const gltf = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)))
  assert.deepEqual(
    gltf.materials.map((m) => m.name),
    materials,
  )
  assert(gltf.images.every((i) => i.bufferView != null && !i.uri))
  for (const t of targets) assert(gltf.materials.find((m) => m.name === t)?.pbrMetallicRoughness.baseColorTexture)
  const sub =
    b.subcategory ||
    Object.keys(groups).find((k) => groups[k].split(' ').some((s) => id === s || id.startsWith(s + '-')))
  assert(sub, id)
  const profiles = []
  for (let p = 0; p < 5; p++) {
    const palette = []
    for (let f = 0; f < 20; f++) {
      const v = index.get(id + '-p' + num(p) + '-f' + num(f))
      assert(
        v &&
          v.base_id === id &&
          v.base_model === b.model &&
          v.base_thumbnail === b.thumbnail &&
          v.placement === placement &&
          v.category === category,
      )
      assert.deepEqual(v.target_materials, targets)
      assert(f ? /^#[0-9a-f]{6}$/i.test(v.color_srgb) : v.color_srgb === null)
      palette.push({ name: v.finish, color: v.color_srgb })
      const profile = { name: v.profile, scale: v.scale_xyz, ...v.dimensions_m }
      if (!f) profiles.push(profile)
      assert.deepEqual(profiles[p], profile)
      for (const [i, k] of ['width', 'height', 'depth'].entries())
        assert(Math.abs(b.dimensions_m[k] * v.scale_xyz[i] - profile[k]) < 0.000051)
    }
    palettes[family] ??= palette
    assert.deepEqual(palette, palettes[family])
  }
  assert.deepEqual(profiles[1].scale, [1, 1, 1])
  records.push({
    id,
    name: b.name.split(' · ')[0],
    description: b.name,
    category,
    sub,
    placement,
    slots: materials,
    family,
    targets,
    profiles,
  })
}
fs.mkdirSync('public/originals', { recursive: true })
for (const b of bases) {
  fs.copyFileSync(path.join(folder, b.model), 'public/' + b.model)
  fs.copyFileSync(path.join(folder, b.thumbnail), 'public/originals/' + b.id + '.png')
}
fs.writeFileSync('src/studio/originals/manifest.json', JSON.stringify({ palettes, records }, null, 2) + '\n')
console.log(records.length, 'GLB y miniaturas,', index.size, 'configuraciones validadas')
