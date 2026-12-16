// TownKit — map positions for gameplay (mission zones, spawn, walkable area)
import { HALF, ROADS } from './town'

export const PLAYER_SPAWN: [number, number, number] = [0, 0, 6]

/** Interaction spots on the road/sidewalk right in front of each mission building (zone radius ~2.5). */
export const MISSION_SPOTS = {
  cityPlanner: { pos: [8, 0, -17.2] as [number, number, number], label: 'ศูนย์พัฒนาเมือง', mission: 1 },
  techPuzzle: { pos: [17.2, 0, 8] as [number, number, number], label: 'ศูนย์นวัตกรรมเทคโนโลยี', mission: 2 },
  crisisDetective: { pos: [-17.2, 0, 8] as [number, number, number], label: 'ศูนย์ข่าวกรองเมือง', mission: 3 },
  futureDecision: { pos: [-8, 0, 17.2] as [number, number, number], label: 'ศูนย์วางแผนอนาคต', mission: 4 },
  // Last stop before results — right beside the central plaza fountain
  // (the roundabout at the map's origin), on the same walkable road axis as
  // the player's own spawn point.
  knowledgeRush: { pos: [0, 0, -6] as [number, number, number], label: 'ลานน้ำพุกลางเมือง', mission: 5 },
}

/** Where the Mission-1 buildings stand (for camera fly-to after building). */
export const SMART_PLOTS = {
  hospital: [-8, 0, -8], school: [8, 0, -8], factory: [-8, 0, 8], museum: [8, 0, 8],
} as const

const WALK_HALF = 2.6       // road half-width (2) + a strip of sidewalk
const ROUNDABOUT_R = 3.6

/** True if the player may stand here: on roads/sidewalk edges, inside the map, not in the fountain. */
export function isWalkable(x: number, z: number) {
  if (Math.abs(x) > HALF - 0.5 || Math.abs(z) > HALF - 0.5) return false
  if (x * x + z * z < ROUNDABOUT_R * ROUNDABOUT_R) return false
  return ROADS.some(r => Math.abs(x - r) <= WALK_HALF || Math.abs(z - r) <= WALK_HALF)
}

/** Move from (x,z) by (dx,dz) and slide along walls instead of stopping dead. */
export function moveWithCollision(x: number, z: number, dx: number, dz: number): [number, number] {
  if (isWalkable(x + dx, z + dz)) return [x + dx, z + dz]
  if (isWalkable(x + dx, z)) return [x + dx, z]
  if (isWalkable(x, z + dz)) return [x, z + dz]
  return [x, z]
}

function onRoadAxis(v: number) {
  return ROADS.some(r => Math.abs(v - r) <= WALK_HALF)
}

/**
 * The center of the map (both x=0 and z=0 roads) is cut by the roundabout, so
 * the x=0/z=0 corridors don't actually connect their north/south or east/west
 * halves — only the outer x=±16 / z=±16 roads form a full loop around it.
 * Classify a point by which side of that outer loop it's on (or nearest to),
 * then hop around the loop's corners to get from one side to another.
 */
type Side = 'N' | 'S' | 'E' | 'W'
const OUTER = 16
const LOOP: Side[] = ['N', 'E', 'S', 'W']
const CORNER: Record<string, [number, number]> = {
  NE: [OUTER, OUTER], EN: [OUTER, OUTER],
  ES: [OUTER, -OUTER], SE: [OUTER, -OUTER],
  SW: [-OUTER, -OUTER], WS: [-OUTER, -OUTER],
  WN: [-OUTER, OUTER], NW: [-OUTER, OUTER],
}

function sideOf(x: number, z: number): Side | null {
  if (Math.abs(z - OUTER) <= WALK_HALF) return 'N'
  if (Math.abs(z + OUTER) <= WALK_HALF) return 'S'
  if (Math.abs(x - OUTER) <= WALK_HALF) return 'E'
  if (Math.abs(x + OUTER) <= WALK_HALF) return 'W'
  return null
}

function loopPath(from: Side, to: Side): Side[] {
  const n = LOOP.length
  const i = LOOP.indexOf(from)
  const j = LOOP.indexOf(to)
  const fwdSteps = (j - i + n) % n
  const bwdSteps = (i - j + n) % n
  const path: Side[] = [from]
  let k = i
  if (fwdSteps <= bwdSteps) {
    while (k !== j) { k = (k + 1) % n; path.push(LOOP[k]) }
  } else {
    while (k !== j) { k = (k - 1 + n) % n; path.push(LOOP[k]) }
  }
  return path
}

/** Build a short series of waypoints from (sx,sz) to (tx,tz) that rides the
 *  outer loop around the roundabout instead of cutting straight through it. */
export function buildWalkRoute(sx: number, sz: number, tx: number, tz: number): [number, number][] {
  const waypoints: [number, number][] = []
  let startSide = sideOf(sx, sz)
  if (!startSide) {
    if (onRoadAxis(sx)) {
      startSide = sz >= 0 ? 'N' : 'S'
      waypoints.push([sx, startSide === 'N' ? OUTER : -OUTER])
    } else {
      startSide = sx >= 0 ? 'E' : 'W'
      waypoints.push([startSide === 'E' ? OUTER : -OUTER, sz])
    }
  }
  const targetSide = sideOf(tx, tz) ?? startSide
  const path = loopPath(startSide, targetSide)
  for (let i = 1; i < path.length; i++) {
    waypoints.push(CORNER[path[i - 1] + path[i]])
  }
  waypoints.push([tx, tz])
  return waypoints
}
