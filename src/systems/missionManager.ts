import type { MissionId } from "../types";

export interface MissionZoneDef {
  id: MissionId;
  position: [number, number, number];
  radius: number;
  title: string;
  subtitle: string;
  color: string;
}

export const MISSION_ZONES: MissionZoneDef[] = [
  {
    id: "planner",
    position: [0, 0, -14],
    radius: 4.2,
    title: "ศูนย์พัฒนาเมืองกลาง",
    subtitle: "Central City Development Office",
    color: "#39C6D8",
  },
  {
    id: "puzzle",
    position: [-15, 0, 2],
    radius: 3.6,
    title: "ศูนย์นวัตกรรมเทคโนโลยี",
    subtitle: "Technology Innovation Center",
    color: "#8875E8",
  },
  {
    id: "detective",
    position: [15, 0, 2],
    radius: 3.6,
    title: "ศูนย์ข่าวกรองเมือง",
    subtitle: "City Intelligence Center",
    color: "#F5C76B",
  },
  {
    id: "future",
    position: [0, 0, 15],
    radius: 3.8,
    title: "ศูนย์วางแผนอนาคต",
    subtitle: "Future Planning Center",
    color: "#91D9C1",
  },
];

export function findNearbyZone(
  playerPos: [number, number, number]
): MissionZoneDef | null {
  for (const zone of MISSION_ZONES) {
    const dx = playerPos[0] - zone.position[0];
    const dz = playerPos[2] - zone.position[2];
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist <= zone.radius) return zone;
  }
  return null;
}
