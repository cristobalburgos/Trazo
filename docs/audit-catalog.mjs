// npm run audit:catalog. Geometry only: triangle coordinates, no ids, material, UVs or normals.
// Normalization by the series dimensions removes resizing a family along X/Y/Z.
import { createServer } from 'vite'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  configFile: false,
})
try {
  const { series, indices } = await server.ssrLoadModule('/src/studio/series.ts')
  const { structure } = await server.ssrLoadModule('/src/studio/structures.ts')
  const { solid } = await server.ssrLoadModule('/src/studio/collectionMesh.ts')
  const all = new Map(),
    categories = new Map(),
    failures = []
  const digest = (buf) => createHash('sha256').update(buf).digest('base64')
  for (const f of series) {
    const cache = new Map()
    for (const n of indices) {
      const hashes = structure(f, n).map((part) => {
        const key = part.join('|')
        if (!cache.has(key)) {
          const geo = solid(part),
            p = geo.getAttribute('position')
          const arr = new Int32Array(p.count * 3)
          for (let i = 0; i < p.count; i++) {
            const x = p.getX(i) / f.w,
              y = p.getY(i) / f.h,
              z = p.getZ(i) / f.d
            if (!Number.isFinite(x + y + z)) throw Error(f.id + '/' + n + ' ' + key)
            arr[3 * i] = Math.round(x * 10000)
            arr[3 * i + 1] = Math.round(y * 10000)
            arr[3 * i + 2] = Math.round(z * 10000)
          }
          cache.set(key, digest(arr))
          geo.dispose()
        }
        return cache.get(key)
      })
      const hash = digest([...new Set(hashes)].sort().join(''))
      if (all.has(hash)) {
        failures.push([all.get(hash), f.id, n])
        continue
      }
      all.set(hash, f.id + '_' + n)
      categories.set(f.category, (categories.get(f.category) || 0) + 1)
    }
  }
  console.log(
    Object.fromEntries(categories),
    all.size,
    'geometrías',
    failures.length,
    'colisiones',
    failures.slice(0, 5),
  )
  assert.equal(failures.length, 0)
  for (const count of categories.values()) assert.ok(count >= 5000)
} finally {
  await server.close()
}
