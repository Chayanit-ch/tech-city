// The four development dimensions the coverage rule balances a run across —
// defined alongside the Knowledge Rush bank, re-exported here since
// RunContent/RushSelection/ItemStatsRecord reference it too.
import type { Dim } from "../data/knowledgeRush.js";
export type { Dim };

export type ScreenId =
  | "landing"
  | "tutorial"
  | "lobby"
  | "game"
  | "result"
  | "ended"
  | "leaderboard"
  | "admin"
  | "codex";

export type MissionId = "planner" | "puzzle" | "detective" | "future" | "rush";

export const MISSION_ORDER: MissionId[] = ["planner", "puzzle", "detective", "future", "rush"];

export type Dimension = "อาชีพ" | "สังคม" | "วัฒนธรรม";

export type BuildingType = "hospital" | "school" | "factory" | "museum";

export interface BuildingDef {
  id: BuildingType;
  name: string;
  nameEn: string;
  cost: number;
  tech: string;
  description: string;
  purpose: string[];
  dimensions: Dimension[];
  reportRef: string;
  color: string;
  accentColor: string;
}

export interface CityProblem {
  id: string;
  text: string;
  solvedBy: BuildingType[];
}

export interface CityBrief {
  id: string;
  name: string;
  problems: CityProblem[];
}

export interface TechApplication {
  id: string;
  text: string;
  explanation: string;
}

export type TechId =
  | "ai"
  | "bigdata"
  | "iot"
  | "cloud"
  | "robotics"
  | "vr"
  | "ar"
  | "5g"
  | "blockchain"
  | "biotech";

export interface TechPoolEntry {
  id: TechId;
  techId: TechId;
  label: string;
  reportRef: string;
  applications: TechApplication[];
}

/** One randomly-chosen application per selected technology for a single run. */
export interface SelectedTechPair {
  techId: TechId;
  label: string;
  reportRef: string;
  application: TechApplication;
}

export interface CrisisClue {
  id: string;
  text: string;
  relevant: boolean;
}

export interface CrisisOption {
  id: string;
  text: string;
  quality: "best" | "partial" | "harmful";
  feedback: string;
}

export interface CrisisCase {
  id: string;
  title: string;
  situation: string;
  clues: CrisisClue[];
  causes: CrisisOption[];
  solutions: CrisisOption[];
  reportRef: string;
}

export type MeterKey = "career" | "society" | "culture" | "risk";

export interface DilemmaPlan {
  id: string;
  text: string;
  quality: "best" | "partial" | "harmful";
  feedback: string;
  meterDelta: Record<MeterKey, number>;
}

export interface DilemmaSafeguard {
  id: string;
  text: string;
  relevant: boolean;
  meterDelta: Record<MeterKey, number>;
}

export interface Dilemma {
  id: string;
  title: string;
  scenario: string;
  plans: DilemmaPlan[];
  safeguards: DilemmaSafeguard[];
  reportRef: string;
}

export interface KnowledgeCard {
  id: string;
  title: string;
  fact: string;
  reportRef: string;
  tag: string;
}

/** The 8 Knowledge Rush item ids selected for one run — same shape used for the resolved RunContent and for the ids-only RunContentIds/room.contentIds. */
export interface RushSelection {
  /** Exactly 4: 2 true + 2 false. */
  tfIds: string[];
  /** Exactly 4, at least one per bin (career/society/culture). */
  sortCardIds: string[];
  /** Exactly 4: 2 pos + 2 neg. */
  posnegCardIds: string[];
  /** Exactly 2. */
  oddIds: string[];
}

/** The fully-resolved content for one play-through, derived from a seed. */
export interface RunContent {
  seed: number;
  cityBrief: CityBrief;
  techPairs: SelectedTechPair[];
  crisisCase: CrisisCase;
  dilemma: Dilemma;
  rush: RushSelection;
}

export interface RunContentIds {
  cityBriefId: string;
  techIds: TechId[];
  crisisCaseId: string;
  dilemmaId: string;
  rush: RushSelection;
}

export interface PlannerAnswer {
  builtTypes: BuildingType[];
}

export interface PuzzleAnswer {
  /** techId -> { applicationId guessed, number of attempts before correct (or final) } */
  matches: Record<string, { applicationId: string; attempts: number; correct: boolean }>;
}

export interface DetectiveAnswer {
  irrelevantClueId: string | null;
  causeId: string | null;
  solutionId: string | null;
}

export interface FutureAnswer {
  planId: string | null;
  safeguardIds: string[];
}

export interface RushAnswer {
  /** itemId -> player's true/false guess, null if time ran out before they answered. */
  tf: Record<string, boolean | null>;
  /** cardId -> bin the player placed it in, null if unanswered. */
  sortBins: Record<string, "career" | "society" | "culture" | null>;
  /** cardId -> bin the player placed it in, null if unanswered. */
  posnegBins: Record<string, "pos" | "neg" | null>;
  /** itemId -> the ORIGINAL (unshuffled) index of the option the player tapped, null if unanswered. Stored by original index, not display position, so per-player option shuffling never affects scoring. */
  oddChoice: Record<string, number | null>;
}

export interface MissionState {
  planner: { completed: boolean; score: number; answer: PlannerAnswer; timeSec: number };
  puzzle: { completed: boolean; score: number; answer: PuzzleAnswer; timeSec: number };
  detective: { completed: boolean; score: number; answer: DetectiveAnswer; timeSec: number };
  future: { completed: boolean; score: number; answer: FutureAnswer; timeSec: number };
  rush: { completed: boolean; score: number; answer: RushAnswer; timeSec: number };
}

export interface LeaderboardEntry {
  id: string;
  nickname: string;
  score: number;
  timeSeconds: number;
  createdAt: number;
  runs?: number;
  missionScores?: Record<MissionId, number>;
}

export type LeaderboardMode = "local" | "cloud";

export interface CityDevelopmentFlags {
  plannerDone: boolean;
  puzzleDone: boolean;
  detectiveDone: boolean;
  futureDone: boolean;
}

export type SkinTone = "light" | "tan" | "brown" | "dark";
export type HairStyle = "short" | "bun" | "curly" | "none";
export type Accessory = "none" | "cap" | "glasses" | "headphones" | "backpack";

export interface Avatar {
  skinTone: SkinTone;
  shirtColor: string;
  hairStyle: HairStyle;
  hairColor: string;
  accessory: Accessory;
}

export type RoomStatusId = "lobby" | "playing" | "ended" | "closed";

/** "incomplete" = the room ended while this player still had missionsDone < 4; their liveScore stands as their score. */
export type PlayerState = "lobby" | "playing" | "finished" | "incomplete";

export interface RoomPlayerRecord {
  id: string;
  nickname: string;
  avatar: Avatar;
  state: PlayerState;
  missionsDone: number;
  liveScore: number;
  bestScore: number;
  bestTimeSec: number;
  bestMissionScores?: Record<MissionId, number>;
  /** % correct per development dimension for the player's best (ranked) run — for the host CSV export. */
  bestDimPct?: Record<Dim, number>;
  runs: number;
  joinedAt: number;
  lastSeen: number;
}

export interface FinalRankingEntry {
  playerId: string;
  nickname: string;
  avatar: Avatar;
  score: number;
  timeSec: number;
}

export interface RoomRecord {
  code: string;
  name: string;
  status: RoomStatusId;
  allowLateJoin: boolean;
  createdAt: number;
  startedAt: number | null;
  endedAt: number | null;
  /** Written once by admin.endGame — the frozen, ordered result every screen reveals identically. */
  finalRanking?: FinalRankingEntry[];
  /** Bumped by admin.reopenLobby so a fresh round's liveScore/missionsDone reset is unambiguous to clients watching. */
  round?: number;
  /** "โหมดทดสอบ" (true, the room default) — every player gets the same testSeed/contentIds and only their first completed run is ranked. false = "โหมดฝึก" (random per player, replays allowed, best score counts). */
  testMode?: boolean;
  /** Set by admin.startGame when testMode is true — every player's /api/start returns this same seed. */
  testSeed?: number | null;
  /** Same content testSeed resolves to via pickRun, stored for host visibility/verification without needing to re-derive it. */
  contentIds?: RunContentIds | null;
  /** Set by the host's "แสดงข้อนี้บนจอ" button — /screen shows a discussion card for this itemId until cleared. */
  reviewItemId?: string | null;
}

/** Aggregated per-item answer stats for one room, written by /api/progress (ranked runs only). Doc id = itemId. */
export interface ItemStatsRecord {
  shown: number;
  correct: number;
  optionCounts: Record<string, number>;
  reportRef: string;
  dim: Dim;
}
