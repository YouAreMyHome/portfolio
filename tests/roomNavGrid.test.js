import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  ROOM_BOUNDS,
  ROOM_OBSTACLES,
  isPointInsideObstacle,
  isWalkable,
  resolveCollision,
  findNearestWalkable,
  findPathAStar,
  NAV_GRID_META,
  getWalkGridSnapshot,
  tracePathAStar,
} from '../src/components/Room/PixelPerson/roomNavGrid.js'
import { ROOM_LANDMARKS } from '../src/data/explorationData.js'
import {
  FLANNEL_PALETTES,
  ROOM_WAYPOINTS,
  computeNavPath,
} from '../src/components/Room/PixelPerson/avatarConfig.js'

describe('roomNavGrid A* pathfinding & collision guard', () => {
  it('treats open room center as walkable and rejects out-of-bounds coordinates', () => {
    assert.equal(isWalkable(0, 1.2), true)
    assert.equal(isPointInsideObstacle(0, 1.2), false)
    assert.equal(isWalkable(5, 0), false)
    assert.equal(isWalkable(0, -5), false)
    assert.equal(isPointInsideObstacle(-4.5, 0), true)
  })

  it('blocks the center of every furniture obstacle in ROOM_OBSTACLES', () => {
    for (const obs of ROOM_OBSTACLES) {
      const cx = (obs.minX + obs.maxX) / 2
      const cz = (obs.minZ + obs.maxZ) / 2
      assert.equal(
        isWalkable(cx, cz),
        false,
        `Expected obstacle "${obs.id}" center (${cx}, ${cz}) to be non-walkable`
      )
    }
  })

  it('resolves collisions smoothly out of furniture AABBs and clamps to room bounds', () => {
    const bed = ROOM_OBSTACLES.find((o) => o.id === 'bed')
    const out = resolveCollision((bed.minX + bed.maxX) / 2, (bed.minZ + bed.maxZ) / 2)
    assert.ok(Number.isFinite(out.x) && Number.isFinite(out.z))
    assert.ok(out.x >= ROOM_BOUNDS.minX && out.x <= ROOM_BOUNDS.maxX)
    assert.ok(out.z >= ROOM_BOUNDS.minZ && out.z <= ROOM_BOUNDS.maxZ)

    const clamped = resolveCollision(-99, 99)
    assert.equal(clamped.x, ROOM_BOUNDS.minX)
    assert.equal(clamped.z, ROOM_BOUNDS.maxZ)
  })

  it('finds a walkable nearby tile when target falls inside bed or desk', () => {
    const nearBed = findNearestWalkable(-2.6, 1.5)
    assert.equal(isWalkable(nearBed.x, nearBed.z), true)

    const nearDesk = findNearestWalkable(-2.5, -2.2)
    assert.equal(isWalkable(nearDesk.x, nearDesk.z), true)
  })

  it('computes valid in-bounds A* paths from spawn to all 16 ROOM_LANDMARKS', () => {
    assert.equal(ROOM_LANDMARKS.length, 16)
    for (const lm of ROOM_LANDMARKS) {
      const path = findPathAStar(0, 1.2, lm.standPos[0], lm.standPos[1])
      assert.ok(Array.isArray(path) && path.length >= 1, `Missing A* path to ${lm.id}`)
      for (const wp of path) {
        assert.ok(
          wp.x >= ROOM_BOUNDS.minX && wp.x <= ROOM_BOUNDS.maxX,
          `Waypoint X out of bounds for ${lm.id}: ${wp.x}`
        )
        assert.ok(
          wp.z >= ROOM_BOUNDS.minZ && wp.z <= ROOM_BOUNDS.maxZ,
          `Waypoint Z out of bounds for ${lm.id}: ${wp.z}`
        )
        assert.equal(
          isWalkable(wp.x, wp.z),
          true,
          `Waypoint (${wp.x}, ${wp.z}) for ${lm.id} landed in obstacle`
        )
      }
    }
  })

  it('exposes avatar flannel palettes and multi-step BFS waypoint paths', () => {
    for (const key of ['navy', 'sage', 'terracotta', 'charcoal', 'lavender']) {
      assert.ok(FLANNEL_PALETTES[key]?.primary && FLANNEL_PALETTES[key]?.dark)
    }

    const path = computeNavPath(ROOM_WAYPOINTS.bedside, 'rainy')
    assert.ok(Array.isArray(path) && path.length >= 3)
    const last = path[path.length - 1]
    assert.equal(last.x, ROOM_WAYPOINTS.rainy[0])
    assert.equal(last.z, ROOM_WAYPOINTS.rainy[2])
  })

  it('captures 30x30 snapshot and traces A* exploration waves + smoothed telemetry', () => {
    const snap = getWalkGridSnapshot()
    assert.equal(snap.dim, NAV_GRID_META.dim)
    assert.equal(snap.cells.length, 30 * 30)
    assert.equal(snap.obstacles, ROOM_OBSTACLES)

    const trace = tracePathAStar(0, 1.2, 2.7, -3.1)
    assert.equal(trace.reachable, true)
    assert.ok(trace.visitedOrder.length >= trace.rawPathCells.length)
    assert.ok(trace.rawPathCells.length >= 2)
    assert.ok(trace.smoothedWorldPath.length >= 1)
    assert.ok(trace.pathLengthMeters > 0)
  })
})
