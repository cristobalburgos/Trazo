// Adapted from editor/packages/core/src/lib/measurement-geometry.ts · MIT · Copyright (c) 2026 Pascal Group Inc.
// See THIRD_PARTY_NOTICES.md
type MeasurementPoint=[number,number,number]
const subtract = (a: MeasurementPoint, b: MeasurementPoint): MeasurementPoint => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
]

const magnitude = (point: MeasurementPoint): number => Math.hypot(point[0], point[1], point[2])

export function measurementDistance(start: MeasurementPoint, end: MeasurementPoint): number {
  return magnitude(subtract(end, start))
}

export function measurementPerimeter(points: readonly MeasurementPoint[]): number {
  if (points.length < 3) return 0
  let length = 0
  for (let index = 0; index < points.length; index++) {
    length += measurementDistance(points[index]!, points[(index + 1) % points.length]!)
  }
  return length
}

