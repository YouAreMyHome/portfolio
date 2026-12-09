/**
 * roomNavGrid - 2D Spatial Navigation Grid, Circle-vs-AABB Sliding Collision & A* Pathfinder
 *
 * Room interior spans [-4, 4] on X and Z (8x8m).
 * Walls sit at X = -4 and Z = -4. Open diorama edges sit at X = +4 and Z = +4.
 * Grid uses 0.25m resolution (30x30 cells over [-3.75, 3.75]) for fast A* + line-of-sight smoothing.
 */

export const ROOM_BOUNDS = {
  minX: -3.62,
  maxX: 3.62,
  minZ: -3.62,
  maxZ: 3.62,
}

const GRID_MIN = -3.75
const CELL_SIZE = 0.25
const GRID_DIM = 30 // 30 * 0.25 = 7.5m -> [-3.75, 3.75]

export const NAV_GRID_META = {
  dim: GRID_DIM,
  min: GRID_MIN,
  cellSize: CELL_SIZE,
}

// Furniture AABBs derived directly from Room component positions
export const ROOM_OBSTACLES = [
  { id: 'bed', minX: -3.9, maxX: -1.65, minZ: 0.25, maxZ: 2.75 },
  { id: 'desk', minX: -3.95, maxX: -1.65, minZ: -3.95, maxZ: -1.45 },
  { id: 'chair', minX: -2.25, maxX: -1.35, minZ: -1.65, maxZ: -0.75 },
  { id: 'tv', minX: 0.0, maxX: 2.0, minZ: -3.95, maxZ: -3.05 },
  { id: 'recordplayer', minX: -0.8, maxX: 0.2, minZ: -3.95, maxZ: -3.1 },
  { id: 'cabinet', minX: 2.55, maxX: 3.9, minZ: -3.9, maxZ: -2.6 },
  { id: 'plant_bush', minX: -3.8, maxX: -2.8, minZ: 2.7, maxZ: 3.7 },
  { id: 'plant_tropical', minX: 1.9, maxX: 2.6, minZ: -3.75, maxZ: -3.0 },
  { id: 'cat', minX: -0.05, maxX: 0.65, minZ: 0.15, maxZ: 0.85 },
]

export function isPointInsideObstacle(x, z, padding = 0.2) {
  if (
    x < ROOM_BOUNDS.minX ||
    x > ROOM_BOUNDS.maxX ||
    z < ROOM_BOUNDS.minZ ||
    z > ROOM_BOUNDS.maxZ
  ) {
    return true
  }
  for (let i = 0; i < ROOM_OBSTACLES.length; i++) {
    const o = ROOM_OBSTACLES[i]
    if (
      x >= o.minX - padding &&
      x <= o.maxX + padding &&
      z >= o.minZ - padding &&
      z <= o.maxZ + padding
    ) {
      return true
    }
  }
  return false
}

export function isWalkable(x, z) {
  return !isPointInsideObstacle(x, z, 0.16)
}

/**
 * Smooth Circle-vs-AABB sliding collision resolution (Zero allocations)
 */
export function resolveCollision(x, z, radius = 0.24, out = { x: 0, z: 0 }) {
  let rx = Math.max(ROOM_BOUNDS.minX, Math.min(ROOM_BOUNDS.maxX, x))
  let rz = Math.max(ROOM_BOUNDS.minZ, Math.min(ROOM_BOUNDS.maxZ, z))

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < ROOM_OBSTACLES.length; i++) {
      const o = ROOM_OBSTACLES[i]
      const closestX = Math.max(o.minX, Math.min(rx, o.maxX))
      const closestZ = Math.max(o.minZ, Math.min(rz, o.maxZ))
      const dx = rx - closestX
      const dz = rz - closestZ
      const distSq = dx * dx + dz * dz

      if (distSq < radius * radius) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq)
          const push = radius - dist
          rx += (dx / dist) * push
          rz += (dz / dist) * push
        } else {
          // Center is inside AABB: push out along shallowest axis
          const leftPen = Math.abs(rx - o.minX)
          const rightPen = Math.abs(o.maxX - rx)
          const topPen = Math.abs(rz - o.minZ)
          const botPen = Math.abs(o.maxZ - rz)
          const minPen = Math.min(leftPen, rightPen, topPen, botPen)
          if (minPen === leftPen) rx = o.minX - radius
          else if (minPen === rightPen) rx = o.maxX + radius
          else if (minPen === topPen) rz = o.minZ - radius
          else rz = o.maxZ + radius
        }
      }
    }
    rx = Math.max(ROOM_BOUNDS.minX, Math.min(ROOM_BOUNDS.maxX, rx))
    rz = Math.max(ROOM_BOUNDS.minZ, Math.min(ROOM_BOUNDS.maxZ, rz))
  }

  out.x = rx
  out.z = rz
  return out
}

export function worldToGrid(x, z) {
  const gx = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((x - GRID_MIN) / CELL_SIZE)))
  const gz = Math.max(0, Math.min(GRID_DIM - 1, Math.floor((z - GRID_MIN) / CELL_SIZE)))
  return [gx, gz]
}

export function gridToWorld(gx, gz) {
  return {
    x: GRID_MIN + (gx + 0.5) * CELL_SIZE,
    z: GRID_MIN + (gz + 0.5) * CELL_SIZE,
  }
}

export function findNearestWalkable(x, z) {
  const clampedX = Math.max(ROOM_BOUNDS.minX, Math.min(ROOM_BOUNDS.maxX, x))
  const clampedZ = Math.max(ROOM_BOUNDS.minZ, Math.min(ROOM_BOUNDS.maxZ, z))
  if (isWalkable(clampedX, clampedZ)) {
    return { x: clampedX, z: clampedZ }
  }

  const [sgx, sgz] = worldToGrid(clampedX, clampedZ)
  let best = { x: 0.15, z: 0.6 }
  let bestDistSq = Infinity

  for (let r = 1; r <= 10; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (Math.abs(dx) !== r && Math.abs(dz) !== r) continue
        const gx = sgx + dx
        const gz = sgz + dz
        if (gx < 0 || gx >= GRID_DIM || gz < 0 || gz >= GRID_DIM) continue
        const pt = gridToWorld(gx, gz)
        if (isWalkable(pt.x, pt.z)) {
          const dSq = (pt.x - clampedX) ** 2 + (pt.z - clampedZ) ** 2
          if (dSq < bestDistSq) {
            bestDistSq = dSq
            best = pt
          }
        }
      }
    }
    if (bestDistSq < Infinity) return best
  }
  return best
}

function hasLineOfSight(ax, az, bx, bz) {
  const dist = Math.hypot(bx - ax, bz - az)
  const steps = Math.max(2, Math.ceil(dist / 0.12))
  for (let i = 1; i < steps; i++) {
    const t = i / steps
    const px = ax + (bx - ax) * t
    const pz = az + (bz - az) * t
    if (!isWalkable(px, pz)) return false
  }
  return true
}

// Precompute static walkability grid once
const WALK_GRID = new Uint8Array(GRID_DIM * GRID_DIM)
for (let gz = 0; gz < GRID_DIM; gz++) {
  for (let gx = 0; gx < GRID_DIM; gx++) {
    const pt = gridToWorld(gx, gz)
    WALK_GRID[gz * GRID_DIM + gx] = isWalkable(pt.x, pt.z) ? 1 : 0
  }
}

const DIRS = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
]

/**
 * Fast A* pathfinder with string-pulling line-of-sight smoothing
 */
export function findPathAStar(startX, startZ, goalX, goalZ) {
  const safeStart = findNearestWalkable(startX, startZ)
  const safeGoal = findNearestWalkable(goalX, goalZ)

  if (hasLineOfSight(safeStart.x, safeStart.z, safeGoal.x, safeGoal.z)) {
    return [safeGoal]
  }

  const [sx, sz] = worldToGrid(safeStart.x, safeStart.z)
  const [gx, gz] = worldToGrid(safeGoal.x, safeGoal.z)

  const total = GRID_DIM * GRID_DIM
  const gScore = new Float32Array(total).fill(Infinity)
  const fScore = new Float32Array(total).fill(Infinity)
  const cameFrom = new Int16Array(total).fill(-1)
  const closed = new Uint8Array(total)

  const startIdx = sz * GRID_DIM + sx
  const goalIdx = gz * GRID_DIM + gx
  gScore[startIdx] = 0
  fScore[startIdx] = Math.hypot(gx - sx, gz - sz)

  const open = [startIdx]

  while (open.length > 0) {
    let bestPos = 0
    let bestF = fScore[open[0]]
    for (let i = 1; i < open.length; i++) {
      const f = fScore[open[i]]
      if (f < bestF) {
        bestF = f
        bestPos = i
      }
    }
    const current = open[bestPos]
    open.splice(bestPos, 1)

    if (current === goalIdx) {
      const raw = []
      let curr = current
      while (curr !== -1 && curr !== startIdx) {
        const cx = curr % GRID_DIM
        const cz = Math.floor(curr / GRID_DIM)
        raw.push(gridToWorld(cx, cz))
        curr = cameFrom[curr]
      }
      raw.reverse()
      if (raw.length > 0) {
        raw[raw.length - 1] = safeGoal
      } else {
        raw.push(safeGoal)
      }

      // String-pulling path smoothing
      const smoothed = []
      let anchor = safeStart
      let idx = 0
      while (idx < raw.length) {
        let furthest = idx
        for (let probe = raw.length - 1; probe > idx; probe--) {
          if (hasLineOfSight(anchor.x, anchor.z, raw[probe].x, raw[probe].z)) {
            furthest = probe
            break
          }
        }
        smoothed.push(raw[furthest])
        anchor = raw[furthest]
        idx = furthest + 1
      }
      return smoothed
    }

    closed[current] = 1
    const cx = current % GRID_DIM
    const cz = Math.floor(current / GRID_DIM)

    for (let d = 0; d < DIRS.length; d++) {
      const [dx, dz, cost] = DIRS[d]
      const nx = cx + dx
      const nz = cz + dz
      if (nx < 0 || nx >= GRID_DIM || nz < 0 || nz >= GRID_DIM) continue
      const nIdx = nz * GRID_DIM + nx
      if (closed[nIdx] || WALK_GRID[nIdx] === 0) continue

      // Prevent diagonal corner cutting
      if (dx !== 0 && dz !== 0) {
        if (WALK_GRID[cz * GRID_DIM + nx] === 0 || WALK_GRID[nz * GRID_DIM + cx] === 0) continue
      }

      const tentativeG = gScore[current] + cost
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = current
        gScore[nIdx] = tentativeG
        fScore[nIdx] = tentativeG + Math.hypot(gx - nx, gz - nz)
        if (!open.includes(nIdx)) {
          open.push(nIdx)
        }
      }
    }
  }

  return [safeGoal]
}

/**
 * Returns an immutable snapshot of the static 30x30 walkability grid & obstacles
 * for visualizers like CodeLabApp.
 */
export function getWalkGridSnapshot() {
  return {
    dim: GRID_DIM,
    min: GRID_MIN,
    cellSize: CELL_SIZE,
    cells: Array.from(WALK_GRID),
    obstacles: ROOM_OBSTACLES,
  }
}

/**
 * Runs A* over WALK_GRID and returns full step telemetry (`visitedOrder`,
 * `rawPathCells`, and string-pulled `smoothedWorldPath`) for interactive visualization.
 */
export function tracePathAStar(startX, startZ, goalX, goalZ) {
  const safeStart = findNearestWalkable(startX, startZ)
  const safeGoal = findNearestWalkable(goalX, goalZ)
  const startCell = worldToGrid(safeStart.x, safeStart.z)
  const goalCell = worldToGrid(safeGoal.x, safeGoal.z)
  const [sx, sz] = startCell
  const [gx, gz] = goalCell

  const total = GRID_DIM * GRID_DIM
  const gScore = new Float32Array(total).fill(Infinity)
  const fScore = new Float32Array(total).fill(Infinity)
  const cameFrom = new Int16Array(total).fill(-1)
  const closed = new Uint8Array(total)

  const startIdx = sz * GRID_DIM + sx
  const goalIdx = gz * GRID_DIM + gx
  gScore[startIdx] = 0
  fScore[startIdx] = Math.hypot(gx - sx, gz - sz)

  const open = [startIdx]
  const visitedOrder = []
  let reachable = false

  while (open.length > 0) {
    let bestPos = 0
    let bestF = fScore[open[0]]
    for (let i = 1; i < open.length; i++) {
      const f = fScore[open[i]]
      if (f < bestF) {
        bestF = f
        bestPos = i
      }
    }
    const current = open[bestPos]
    open.splice(bestPos, 1)
    visitedOrder.push(current)

    if (current === goalIdx) {
      reachable = true
      break
    }

    closed[current] = 1
    const cx = current % GRID_DIM
    const cz = Math.floor(current / GRID_DIM)

    for (let d = 0; d < DIRS.length; d++) {
      const [dx, dz, cost] = DIRS[d]
      const nx = cx + dx
      const nz = cz + dz
      if (nx < 0 || nx >= GRID_DIM || nz < 0 || nz >= GRID_DIM) continue
      const nIdx = nz * GRID_DIM + nx
      if (closed[nIdx] || WALK_GRID[nIdx] === 0) continue

      if (dx !== 0 && dz !== 0) {
        if (WALK_GRID[cz * GRID_DIM + nx] === 0 || WALK_GRID[nz * GRID_DIM + cx] === 0) continue
      }

      const tentativeG = gScore[current] + cost
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = current
        gScore[nIdx] = tentativeG
        fScore[nIdx] = tentativeG + Math.hypot(gx - nx, gz - nz)
        if (!open.includes(nIdx)) {
          open.push(nIdx)
        }
      }
    }
  }

  const rawPathCells = []
  if (reachable) {
    let curr = goalIdx
    while (curr !== -1) {
      rawPathCells.push(curr)
      if (curr === startIdx) break
      curr = cameFrom[curr]
    }
    rawPathCells.reverse()
  }

  const smoothedWorldPath = findPathAStar(startX, startZ, goalX, goalZ)
  let pathLengthMeters = 0
  let prevPt = safeStart
  for (let i = 0; i < smoothedWorldPath.length; i++) {
    const wp = smoothedWorldPath[i]
    pathLengthMeters += Math.hypot(wp.x - prevPt.x, wp.z - prevPt.z)
    prevPt = wp
  }

  return {
    startCell,
    goalCell,
    safeStart,
    safeGoal,
    visitedOrder,
    rawPathCells,
    smoothedWorldPath,
    exploredCount: visitedOrder.length,
    pathLengthMeters: Number(pathLengthMeters.toFixed(2)),
    reachable,
  }
}
