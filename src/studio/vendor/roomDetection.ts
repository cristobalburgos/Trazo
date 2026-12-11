// Adapted from openPlan3D/src/lib/utils/roomDetection.ts · MIT · Copyright (c) 2026 theLodgeStudio
// See THIRD_PARTY_NOTICES.md
type Point={x:number;y:number}
type Wall={id:string;start:Point;end:Point}
type Room={walls:string[];area:number}
const wallPathSpans=(w:Wall)=>[w]
const EPSILON=.001
function ptEq(a: Point, b: Point): boolean {
  return Math.abs(a.x - b.x) < EPSILON && Math.abs(a.y - b.y) < EPSILON;
}

interface Edge {
  wallId: string;
  wallIds?: string[];
  start: Point;
  end: Point;
}

/**
 * Find endpoint T-junctions and intersections between faceted wall segments.
 * Split such walls into sub-segments so the graph correctly represents all connections.
 */
function splitWallsAtJunctions(walls: Wall[]): Edge[] {
  // Collect all endpoints
  const endpoints: Point[] = [];
  for (const w of walls) {
    endpoints.push(w.start, w.end);
  }

  // For each wall, find any endpoints (from other walls) that lie on its interior
  interface SplitWall {
    wallId: string;
    start: Point;
    end: Point;
    splitPoints: { point: Point; t: number }[];
  }

  // Use the same facets as the 3D wall mesh. Keep source IDs so room metadata
  // continues to follow boundary identity rather than generated facet numbers.
  const splitWalls: SplitWall[] = walls.flatMap(w => wallPathSpans(w).map(span => ({
    wallId: w.id,
    start: span.start,
    end: span.end,
    splitPoints: [],
  })));

  for (let wi = 0; wi < splitWalls.length; wi++) {
    const w = splitWalls[wi];
    const dx = w.end.x - w.start.x;
    const dy = w.end.y - w.start.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < EPSILON * EPSILON) continue;

    for (const ep of endpoints) {
      // Skip if this endpoint is one of the wall's own endpoints
      if (ptEq(ep, w.start) || ptEq(ep, w.end)) continue;

      // Project ep onto the wall segment
      const t = ((ep.x - w.start.x) * dx + (ep.y - w.start.y) * dy) / lenSq;
      if (t <= EPSILON / Math.sqrt(lenSq) || t >= 1 - EPSILON / Math.sqrt(lenSq)) continue;

      // Check distance from ep to the projected point
      const projX = w.start.x + t * dx;
      const projY = w.start.y + t * dy;
      const dist = Math.sqrt((ep.x - projX) ** 2 + (ep.y - projY) ** 2);
      if (dist < EPSILON) {
        // Check we haven't already added a point at this location
        const already = splitWalls[wi].splitPoints.some(sp => ptEq(sp.point, ep));
        if (!already) {
          splitWalls[wi].splitPoints.push({ point: { x: ep.x, y: ep.y }, t });
        }
      }
    }
  }

  // Interior crossings need a vertex on BOTH walls. Endpoint-only splitting
  // otherwise leaves crossing dividers disconnected in the planar face graph.
  for (let i = 0; i < splitWalls.length; i++) {
    const a = splitWalls[i];
    for (let j = i + 1; j < splitWalls.length; j++) {
      const b = splitWalls[j];
      if (a.wallId === b.wallId) continue;
      if (Math.max(a.start.x, a.end.x) < Math.min(b.start.x, b.end.x) ||
          Math.max(b.start.x, b.end.x) < Math.min(a.start.x, a.end.x) ||
          Math.max(a.start.y, a.end.y) < Math.min(b.start.y, b.end.y) ||
          Math.max(b.start.y, b.end.y) < Math.min(a.start.y, a.end.y)) continue;
      const ax = a.end.x - a.start.x, ay = a.end.y - a.start.y;
      const bx = b.end.x - b.start.x, by = b.end.y - b.start.y;
      const cross = ax * by - ay * bx;
      if (Math.abs(cross) <= 1e-10 * Math.hypot(ax, ay) * Math.hypot(bx, by)) continue;
      const dx = b.start.x - a.start.x, dy = b.start.y - a.start.y;
      const t = (dx * by - dy * bx) / cross, u = (dx * ay - dy * ax) / cross;
      if (t < 0 || t > 1 || u < 0 || u > 1) continue;
      const point = { x: a.start.x + t * ax, y: a.start.y + t * ay };
      for (const [wall, position] of [[a, t], [b, u]] as const) {
        if (ptEq(point, wall.start) || ptEq(point, wall.end) || wall.splitPoints.some(p => ptEq(p.point, point))) continue;
        wall.splitPoints.push({ point, t: position });
      }
    }
  }

  // Build edges: for walls with split points, create sub-segments
  const edges: Edge[] = [];
  for (const sw of splitWalls) {
    if (sw.splitPoints.length === 0) {
      edges.push({ wallId: sw.wallId, start: sw.start, end: sw.end });
    } else {
      // Sort split points by t
      sw.splitPoints.sort((a, b) => a.t - b.t);
      let prev = sw.start;
      for (const sp of sw.splitPoints) {
        edges.push({ wallId: sw.wallId, start: prev, end: sp.point });
        prev = sp.point;
      }
      edges.push({ wallId: sw.wallId, start: prev, end: sw.end });
    }
  }

  // A coincident segment is one graph edge with all of its source aliases.
  // Endpoint splitting above also partitions partial collinear overlaps.
  const unique: Edge[] = [];
  for (const edge of edges) {
    if (ptEq(edge.start, edge.end)) continue;
    const existing = unique.find(e => (ptEq(e.start, edge.start) && ptEq(e.end, edge.end)) ||
      (ptEq(e.start, edge.end) && ptEq(e.end, edge.start)));
    if (existing) existing.wallIds = [...new Set([...(existing.wallIds ?? [existing.wallId]), edge.wallId])].sort();
    else unique.push({ ...edge, wallIds: [edge.wallId] });
  }
  return unique;
}

export function faces(walls:Wall[]){return detectSplitRooms(splitWallsAtJunctions(walls))}
/** A detected room and the outline of the face it was traced from. */
interface RoomFace {
  room: Room;
  polygon: Point[];
}

/** Drop the out-and-back steps a face walk takes along a dead-end wall
 * (a -> b -> a), so a stub leaves no zero-width spike in the outline. Takes the
 * closed walk's vertices (the first is not repeated at the end) and cancels
 * every step that the next step retraces. */
function withoutSpikes(walk: number[]): number[] {
  const steps: [number, number][] = [];
  for (let i = 0; i < walk.length; i++) {
    const from = walk[i], to = walk[(i + 1) % walk.length], last = steps[steps.length - 1];
    if (last && last[0] === to && last[1] === from) steps.pop();
    else steps.push([from, to]);
  }
  // A stub can also hang off the vertex where the walk began.
  while (steps.length > 1 && steps[0][1] === steps[steps.length - 1][0]) { steps.shift(); steps.pop(); }
  return steps.map(([from]) => from);
}

function detectSplitRooms(splitEdges: Edge[]): RoomFace[] {
  // Build adjacency: collect unique vertices & edges
  const vertices: Point[] = [];
  const edges: Edge[] = [];

  function findOrAddVertex(p: Point): number {
    for (let i = 0; i < vertices.length; i++) {
      if (ptEq(vertices[i], p)) return i;
    }
    vertices.push({ x: p.x, y: p.y });
    return vertices.length - 1;
  }

  for (const e of splitEdges) {
    const si = findOrAddVertex(e.start);
    const ei = findOrAddVertex(e.end);
    if (si !== ei) {
      edges.push({ ...e, start: vertices[si], end: vertices[ei] });
    }
  }

  // Build adjacency list
  const adj = new Map<number, { to: number; wallIds: string[]; angle: number }[]>();
  for (const e of edges) {
    const si = findOrAddVertex(e.start);
    const ei = findOrAddVertex(e.end);
    const angle1 = Math.atan2(e.end.y - e.start.y, e.end.x - e.start.x);
    const angle2 = Math.atan2(e.start.y - e.end.y, e.start.x - e.end.x);
    if (!adj.has(si)) adj.set(si, []);
    if (!adj.has(ei)) adj.set(ei, []);
    adj.get(si)!.push({ to: ei, wallIds: e.wallIds ?? [e.wallId], angle: angle1 });
    adj.get(ei)!.push({ to: si, wallIds: e.wallIds ?? [e.wallId], angle: angle2 });
  }

  // Sort adjacency by angle for each vertex
  for (const [, neighbors] of adj) {
    neighbors.sort((a, b) => a.angle - b.angle);
  }

  // Find minimal cycles using "next edge" (leftmost turn) traversal
  const usedDirected = new Set<string>();
  const rooms: Room[] = [];
  const polygons: Point[][] = [];


  // A face walks a dead-end wall inside a room out and back, so it can visit
  // every undirected edge twice. Budget by directed edges, plus one step to
  // observe the closing return to the starting directed edge.
  const maxCycleSteps = 2 * edges.length + 1;

  for (const e of edges) {
    const si = findOrAddVertex(e.start);
    const ei = findOrAddVertex(e.end);
    for (const [from, to] of [[si, ei], [ei, si]]) {
      const key = `${from}-${to}`;
      if (usedDirected.has(key)) continue;

      // Trace cycle
      const cycle: number[] = [from];
      const wallIds: string[] = [];
      let cur = from;
      let next = to;
      let closed = false;

      for (let step = 0; step < maxCycleSteps; step++) {
        // A face is closed when it returns to its starting directed edge. It
        // may pass through `from` earlier (a dead-end branch hanging off it is
        // walked out and back), so a return to the vertex alone is not closure.
        if (step > 0 && cur === from && next === to) { closed = true; break; }
        const dk = `${cur}-${next}`;
        if (usedDirected.has(dk)) break;
        usedDirected.add(dk);
        cycle.push(next);

        // Find the wall for this edge
        const neighbors = adj.get(cur);
        const edgeInfo = neighbors?.find(n => n.to === next);
        if (edgeInfo) wallIds.push(...edgeInfo.wallIds);

        // Pick the next edge clockwise from the back direction at `next`.
        // This is the standard planar face-finding step and traces minimal
        // interior faces CCW (positive signed area) in math coordinates.
        const inAngle = Math.atan2(vertices[cur].y - vertices[next].y, vertices[cur].x - vertices[next].x);
        const neighbors2 = adj.get(next);
        if (!neighbors2 || neighbors2.length === 0) break;

        let bestIdx = -1;
        let bestDelta = Infinity;
        for (let i = 0; i < neighbors2.length; i++) {
          const n = neighbors2[i];
          // Skip going back along the same edge only if other options exist
          if (n.to === cur && neighbors2.length > 1) continue;
          // CW delta from back direction; smallest wins.
          let delta = inAngle - n.angle;
          if (delta <= 1e-9) delta += Math.PI * 2;
          if (delta < bestDelta) {
            bestDelta = delta;
            bestIdx = i;
          }
        }
        if (bestIdx === -1) break;

        cur = next;
        next = neighbors2[bestIdx].to;
      }

      if (!closed || cycle.length < 4) continue;

      // Compute signed area using shoelace.
      // With this traversal (smallest CCW turn from the reverse-direction) in
      // screen coordinates, interior faces have positive signed area and the
      // outer (unbounded) face is negative — skip it so it isn't counted as a room.
      // The traced face is the room's outline: walls shared with a neighbour
      // bound it only along the sub-segments this walk took.
      const poly = withoutSpikes(cycle.slice(0, -1)).map(i => ({ x: vertices[i].x, y: vertices[i].y }));
      const signedArea = shoelace(poly);
      if (signedArea <= 0) continue;
      const area = signedArea;

      if(area<.01) continue
      rooms.push({walls:[...new Set(wallIds)],area})
      polygons.push(poly)
    }
  }
  return rooms.map((room,i)=>({room,polygon:polygons[i]}))
}
function shoelace(pts: Point[]): number {
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    sum += pts[i].x * pts[j].y - pts[j].x * pts[i].y;
  }
  return sum / 2;
}

