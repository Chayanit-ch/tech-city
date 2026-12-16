import { findBuilding } from "../data/buildings.js";
import { TF_ITEMS, SORT_CARDS, POSNEG_CARDS, ODD_ITEMS } from "../data/knowledgeRush.js";
import type {
  CrisisCase,
  Dilemma,
  CityBrief,
  DetectiveAnswer,
  FutureAnswer,
  MissionState,
  PlannerAnswer,
  PuzzleAnswer,
  RushAnswer,
  RushSelection,
} from "../types/index.js";

export const MISSION_MAX = {
  planner: 120,
  puzzle: 80,
  detective: 100,
  future: 100,
  rush: 100,
} as const;

export const TOTAL_MAX = 500;
export const STARTING_BUDGET = 100;

function clamp(value: number, max: number): number {
  return Math.max(0, Math.min(max, Math.round(value)));
}

/**
 * Rewards covering the brief's problems and touching all three development
 * dimensions, not simply building the most structures.
 */
export function scorePlanner(brief: CityBrief, answer: PlannerAnswer): number {
  const built = answer.builtTypes;
  if (built.length === 0) return 0;

  const needsCovered = brief.problems.filter((problem) =>
    problem.solvedBy.some((type) => built.includes(type))
  ).length;
  const needsScore = needsCovered * 20;

  const dimensions = new Set<string>();
  for (const type of built) {
    const def = findBuilding(type);
    def?.dimensions.forEach((d) => dimensions.add(d));
  }
  const balanceScore = dimensions.size >= 3 ? 36 : dimensions.size === 2 ? 16 : 0;

  const spent = built.reduce((sum, type) => sum + (findBuilding(type)?.cost ?? 0), 0);
  const budgetScore = spent > STARTING_BUDGET ? 0 : spent >= 80 ? 24 : spent >= 60 ? 12 : 0;

  return clamp(needsScore + balanceScore + budgetScore, MISSION_MAX.planner);
}

/** 16 pts for a first-try correct match, 8 pts if it took 2+ tries, 0 if never correct. */
export function scorePuzzle(answer: PuzzleAnswer): number {
  let total = 0;
  for (const m of Object.values(answer.matches)) {
    if (!m.correct) continue;
    total += m.attempts <= 1 ? 16 : 8;
  }
  return clamp(total, MISSION_MAX.puzzle);
}

/** A "partial" solution/plan still helps but misses a key part — scored at 40% of a "best" answer. */
const PARTIAL_FRACTION = 0.4;

export function scoreDetective(crisisCase: CrisisCase, answer: DetectiveAnswer): number {
  const redHerring = crisisCase.clues.find((c) => !c.relevant);
  const redHerringScore = redHerring && answer.irrelevantClueId === redHerring.id ? 20 : 0;

  const cause = crisisCase.causes.find((c) => c.id === answer.causeId);
  const causeScore = cause?.quality === "best" ? 32 : 0;

  const solution = crisisCase.solutions.find((s) => s.id === answer.solutionId);
  const solutionBest = 48;
  const solutionScore =
    solution?.quality === "best" ? solutionBest : solution?.quality === "partial" ? solutionBest * PARTIAL_FRACTION : 0;

  return clamp(redHerringScore + causeScore + solutionScore, MISSION_MAX.detective);
}

export function scoreFuture(dilemma: Dilemma, answer: FutureAnswer): number {
  const plan = dilemma.plans.find((p) => p.id === answer.planId);
  const planBest = 48;
  const planScore = plan?.quality === "best" ? planBest : plan?.quality === "partial" ? planBest * PARTIAL_FRACTION : 0;

  const relevantSelected = answer.safeguardIds.filter((id) =>
    dilemma.safeguards.some((s) => s.id === id && s.relevant)
  ).length;
  const safeguardScore = Math.min(2, relevantSelected) * 20;

  const riskBonus = plan?.quality !== "harmful" && relevantSelected >= 1 ? 12 : 0;

  return clamp(planScore + safeguardScore + riskBonus, MISSION_MAX.future);
}

function emptyRushAnswer(): RushAnswer {
  return { tf: {}, sortBins: {}, posnegBins: {}, oddChoice: {} };
}

/**
 * Knowledge Rush: 4 swipe TF (10 each) + 1 sort-3-bins round of 4 cards (5
 * each) + 1 benefit/impact round of 4 cards (5 each) + 2 odd-one-out (10
 * each) = 100. No speed bonus — time is only ever a tie-breaker, same as
 * every other mission. `oddChoice` is matched by the option's ORIGINAL
 * index (see RushAnswer), so per-player option shuffling never affects it.
 */
export function scoreRush(selection: RushSelection, answer: RushAnswer | undefined): number {
  const a = answer ?? emptyRushAnswer();
  let total = 0;

  for (const id of selection.tfIds) {
    const item = TF_ITEMS.find((t) => t.id === id);
    if (item && a.tf[id] === item.answer) total += 10;
  }
  for (const id of selection.sortCardIds) {
    const card = SORT_CARDS.find((c) => c.id === id);
    if (card && a.sortBins[id] === card.bin) total += 5;
  }
  for (const id of selection.posnegCardIds) {
    const card = POSNEG_CARDS.find((c) => c.id === id);
    if (card && a.posnegBins[id] === card.bin) total += 5;
  }
  for (const id of selection.oddIds) {
    const item = ODD_ITEMS.find((o) => o.id === id);
    if (item && a.oddChoice[id] === item.oddIndex) total += 10;
  }

  return clamp(total, MISSION_MAX.rush);
}

export function totalScore(missions: MissionState): number {
  const total =
    missions.planner.score +
    missions.puzzle.score +
    missions.detective.score +
    missions.future.score +
    missions.rush.score;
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
