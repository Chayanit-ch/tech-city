export type ScreenId =
  | "landing"
  | "tutorial"
  | "game"
  | "result"
  | "leaderboard"
  | "admin";

export type MissionId = "planner" | "puzzle" | "detective" | "future";

export type BuildingType = "hospital" | "school" | "factory" | "museum";

export interface BuildingDef {
  id: BuildingType;
  name: string;
  nameEn: string;
  cost: number;
  tech: string;
  description: string;
  purpose: string[];
  color: string;
  accentColor: string;
}

export interface PlacedBuilding {
  plotId: string;
  type: BuildingType;
}

export interface MissionState {
  planner: { completed: boolean; score: number; buildings: PlacedBuilding[] };
  puzzle: { completed: boolean; score: number; matches: Record<string, string> };
  detective: { completed: boolean; score: number; choice: string | null };
  future: { completed: boolean; score: number; choice: string | null };
}

export interface LeaderboardEntry {
  id: string;
  nickname: string;
  score: number;
  timeSeconds: number;
  createdAt: number;
  missionScores?: Record<MissionId, number>;
}

export type LeaderboardMode = "local" | "cloud";

export interface CityDevelopmentFlags {
  plannerDone: boolean;
  puzzleDone: boolean;
  detectiveDone: boolean;
  futureDone: boolean;
}
