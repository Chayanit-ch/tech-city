import { BUILDINGS, STARTING_BUDGET } from "../data/buildings";
import type { BuildingType, MissionState } from "../types";

export const MISSION_MAX = {
  planner: 150,
  puzzle: 100,
  detective: 125,
  future: 125,
} as const;

export const TOTAL_MAX = 500;

function clamp(value: number, max: number): number {
  return Math.max(0, Math.min(max, Math.round(value)));
}

/**
 * Rewards covering all three development dimensions (career/health, education,
 * industry+culture) and sensible budget usage rather than just building count.
 */
export function scorePlanner(builtTypes: BuildingType[]): number {
  const unique = new Set(builtTypes);
  const max = MISSION_MAX.planner;

  if (unique.size === 0) return 0;

  const coverageScore = (unique.size / BUILDINGS.length) * 80;

  const spent = builtTypes.reduce((sum, type) => {
    const b = BUILDINGS.find((x) => x.id === type);
    return sum + (b?.cost ?? 0);
  }, 0);
  const utilization = Math.min(spent / STARTING_BUDGET, 1);
  const efficiencyScore = utilization * 40;

  const balanceBonus = unique.size >= 3 ? 30 : unique.size === 2 ? 15 : 0;

  return clamp(coverageScore + efficiencyScore + balanceBonus, max);
}

export function scorePuzzle(matches: Record<string, string>): number {
  const correctMap: Record<string, string> = {
    doctor: "ai",
    sensor: "iot",
    heritage: "vr",
    employment: "bigdata",
  };
  let correct = 0;
  for (const [target, tech] of Object.entries(matches)) {
    if (correctMap[target] === tech) correct += 1;
  }
  return clamp(correct * 25, MISSION_MAX.puzzle);
}

export function scoreDetective(choiceQuality: "best" | "mid" | "bad" | "poor" | null): number {
  switch (choiceQuality) {
    case "best":
      return MISSION_MAX.detective;
    case "mid":
      return clamp(MISSION_MAX.detective * 0.55, MISSION_MAX.detective);
    case "poor":
      return clamp(MISSION_MAX.detective * 0.25, MISSION_MAX.detective);
    case "bad":
      return clamp(MISSION_MAX.detective * 0.1, MISSION_MAX.detective);
    default:
      return 0;
  }
}

export function scoreFuture(choiceQuality: "best" | "mid" | "bad" | "poor" | null): number {
  switch (choiceQuality) {
    case "best":
      return MISSION_MAX.future;
    case "mid":
      return clamp(MISSION_MAX.future * 0.5, MISSION_MAX.future);
    case "poor":
      return clamp(MISSION_MAX.future * 0.25, MISSION_MAX.future);
    case "bad":
      return clamp(MISSION_MAX.future * 0.1, MISSION_MAX.future);
    default:
      return 0;
  }
}

export function totalScore(missions: MissionState): number {
  const total =
    missions.planner.score + missions.puzzle.score + missions.detective.score + missions.future.score;
  return clamp(total, TOTAL_MAX);
}

export interface GradeInfo {
  title: string;
  titleTh: string;
  message: string;
}

export function getGrade(score: number): GradeInfo {
  if (score >= 450)
    return {
      title: "FUTURE MASTER",
      titleTh: "ปรมาจารย์แห่งอนาคต",
      message: "คุณคือผู้นำการเปลี่ยนแปลงตัวจริง! เมืองของคุณสมดุลทั้งเทคโนโลยี สังคม และวัฒนธรรม",
    };
  if (score >= 400)
    return {
      title: "SMART CITY ARCHITECT",
      titleTh: "สถาปนิกเมืองอัจฉริยะ",
      message: "ยอดเยี่ยม! คุณออกแบบเมืองได้อย่างชาญฉลาดและรอบด้าน",
    };
  if (score >= 325)
    return {
      title: "INNOVATION BUILDER",
      titleTh: "ผู้สร้างนวัตกรรม",
      message: "ดีมาก คุณเข้าใจการใช้เทคโนโลยีเพื่อพัฒนาเมืองได้อย่างดี",
    };
  if (score >= 250)
    return {
      title: "CITY DEVELOPER",
      titleTh: "นักพัฒนาเมือง",
      message: "คุณกำลังเรียนรู้การสร้างสมดุลระหว่างเทคโนโลยีและผู้คนได้ดีขึ้นเรื่อย ๆ",
    };
  return {
    title: "RISING EXPLORER",
    titleTh: "นักสำรวจผู้เริ่มต้น",
    message: "นี่เป็นก้าวแรกที่ดี! ลองเล่นอีกครั้งเพื่อสร้างเมืองในฝันให้สมบูรณ์ยิ่งขึ้น",
  };
}
