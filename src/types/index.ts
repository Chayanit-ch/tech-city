export type ScreenId =
  | "landing"
  | "tutorial"
  | "lobby"
  | "game"
  | "result"
  | "leaderboard"
  | "admin"
  | "codex";

export type MissionId = "planner" | "puzzle" | "detective" | "future";

export const MISSION_ORDER: MissionId[] = ["planner", "puzzle", "detective", "future"];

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

/** The fully-resolved content for one play-through, derived from a seed. */
export interface RunContent {
  seed: number;
  cityBrief: CityBrief;
  techPairs: SelectedTechPair[];
  crisisCase: CrisisCase;
  dilemma: Dilemma;
}

export interface RunContentIds {
  cityBriefId: string;
  techIds: TechId[];
  crisisCaseId: string;
  dilemmaId: string;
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

export interface MissionState {
  planner: { completed: boolean; score: number; answer: PlannerAnswer; timeSec: number };
  puzzle: { completed: boolean; score: number; answer: PuzzleAnswer; timeSec: number };
  detective: { completed: boolean; score: number; answer: DetectiveAnswer; timeSec: number };
  future: { completed: boolean; score: number; answer: FutureAnswer; timeSec: number };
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

export type PlayerState = "lobby" | "playing" | "finished";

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
  runs: number;
  joinedAt: number;
  lastSeen: number;
}

export interface RoomRecord {
  code: string;
  name: string;
  status: RoomStatusId;
  allowLateJoin: boolean;
  createdAt: number;
  startedAt: number | null;
  endedAt: number | null;
}
