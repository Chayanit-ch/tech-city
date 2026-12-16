import { MISSION_SPOTS } from "../townkit";
import type { MissionId } from "../types";

type SpotKey = keyof typeof MISSION_SPOTS;

const SPOT_TO_MISSION: Record<SpotKey, MissionId> = {
  cityPlanner: "planner",
  techPuzzle: "puzzle",
  crisisDetective: "detective",
  futureDecision: "future",
  knowledgeRush: "rush",
};

export interface MissionZoneDef {
  id: MissionId;
  pos: [number, number, number];
  label: string;
}

export const MISSION_COLORS: Record<MissionId, string> = {
  planner: "#39C6D8",
  puzzle: "#8875E8",
  detective: "#F5C76B",
  future: "#91D9C1",
  rush: "#F08080",
};

export const ZONES: MissionZoneDef[] = (Object.keys(MISSION_SPOTS) as SpotKey[]).map((key) => ({
  id: SPOT_TO_MISSION[key],
  pos: MISSION_SPOTS[key].pos,
  label: MISSION_SPOTS[key].label,
}));

export const INTERACT_RADIUS = 2.5;

export function findNearbyZone(x: number, z: number): MissionZoneDef | null {
  for (const zone of ZONES) {
    const dx = x - zone.pos[0];
    const dz = z - zone.pos[2];
    if (Math.sqrt(dx * dx + dz * dz) <= INTERACT_RADIUS) return zone;
  }
  return null;
}
