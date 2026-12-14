import { create } from "zustand";
import type {
  BuildingType,
  MissionId,
  MissionState,
  PlacedBuilding,
  ScreenId,
} from "../types";
import { BUILDINGS, STARTING_BUDGET } from "../data/buildings";
import {
  scoreDetective,
  scoreFuture,
  scorePlanner,
  scorePuzzle,
  totalScore,
} from "../systems/scoring";

const initialMissions: MissionState = {
  planner: { completed: false, score: 0, buildings: [] },
  puzzle: { completed: false, score: 0, matches: {} },
  detective: { completed: false, score: 0, choice: null },
  future: { completed: false, score: 0, choice: null },
};

interface GameStore {
  screen: ScreenId;
  setScreen: (s: ScreenId) => void;

  nickname: string;
  setNickname: (n: string) => void;

  muted: boolean;
  toggleMuted: () => void;

  tutorialSeen: boolean;
  markTutorialSeen: () => void;

  activeMission: MissionId | null;
  setActiveMission: (m: MissionId | null) => void;

  missions: MissionState;

  budget: number;
  placeBuilding: (plotId: string, type: BuildingType) => void;
  removeBuilding: (plotId: string) => void;
  confirmPlanner: () => void;

  setPuzzleMatch: (targetId: string, techId: string) => void;
  confirmPuzzle: () => void;

  setDetectiveChoice: (choiceId: string, quality: "best" | "mid" | "bad" | "poor") => void;
  setFutureChoice: (choiceId: string, quality: "best" | "mid" | "bad" | "poor") => void;

  startTime: number | null;
  endTime: number | null;
  startRun: () => void;
  endRun: () => void;
  elapsedSeconds: () => number;

  resetGame: () => void;

  playerPos: [number, number, number];
  setPlayerPos: (p: [number, number, number]) => void;

  lastLeaderboardRank: number | null;
  setLastLeaderboardRank: (r: number | null) => void;

  nearbyZoneId: MissionId | null;
  setNearbyZoneId: (id: MissionId | null) => void;

  paused: boolean;
  setPaused: (p: boolean) => void;

  finaleActive: boolean;
  setFinaleActive: (v: boolean) => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  screen: "landing",
  setScreen: (screen) => set({ screen }),

  nickname: "",
  setNickname: (nickname) => set({ nickname }),

  muted: false,
  toggleMuted: () => set((s) => ({ muted: !s.muted })),

  tutorialSeen: false,
  markTutorialSeen: () => set({ tutorialSeen: true }),

  activeMission: null,
  setActiveMission: (activeMission) => set({ activeMission }),

  missions: initialMissions,

  budget: STARTING_BUDGET,

  placeBuilding: (plotId, type) =>
    set((s) => {
      const building = BUILDINGS.find((b) => b.id === type);
      if (!building) return s;
      const existing = s.missions.planner.buildings.find((b) => b.plotId === plotId);
      const refund = existing
        ? BUILDINGS.find((b) => b.id === existing.type)?.cost ?? 0
        : 0;
      if (s.budget + refund < building.cost) return s;
      const buildings: PlacedBuilding[] = [
        ...s.missions.planner.buildings.filter((b) => b.plotId !== plotId),
        { plotId, type },
      ];
      return {
        budget: s.budget + refund - building.cost,
        missions: { ...s.missions, planner: { ...s.missions.planner, buildings } },
      };
    }),

  removeBuilding: (plotId) =>
    set((s) => {
      const existing = s.missions.planner.buildings.find((b) => b.plotId === plotId);
      if (!existing) return s;
      const refund = BUILDINGS.find((b) => b.id === existing.type)?.cost ?? 0;
      return {
        budget: s.budget + refund,
        missions: {
          ...s.missions,
          planner: {
            ...s.missions.planner,
            buildings: s.missions.planner.buildings.filter((b) => b.plotId !== plotId),
          },
        },
      };
    }),

  confirmPlanner: () =>
    set((s) => {
      const types = s.missions.planner.buildings.map((b) => b.type);
      const score = scorePlanner(types);
      return {
        missions: { ...s.missions, planner: { ...s.missions.planner, completed: true, score } },
      };
    }),

  setPuzzleMatch: (targetId, techId) =>
    set((s) => ({
      missions: {
        ...s.missions,
        puzzle: {
          ...s.missions.puzzle,
          matches: { ...s.missions.puzzle.matches, [targetId]: techId },
        },
      },
    })),

  confirmPuzzle: () =>
    set((s) => {
      const score = scorePuzzle(s.missions.puzzle.matches);
      return {
        missions: { ...s.missions, puzzle: { ...s.missions.puzzle, completed: true, score } },
      };
    }),

  setDetectiveChoice: (choiceId, quality) =>
    set((s) => ({
      missions: {
        ...s.missions,
        detective: {
          ...s.missions.detective,
          completed: true,
          choice: choiceId,
          score: scoreDetective(quality),
        },
      },
    })),

  setFutureChoice: (choiceId, quality) =>
    set((s) => ({
      missions: {
        ...s.missions,
        future: {
          ...s.missions.future,
          completed: true,
          choice: choiceId,
          score: scoreFuture(quality),
        },
      },
    })),

  startTime: null,
  endTime: null,
  startRun: () => set({ startTime: Date.now(), endTime: null }),
  endRun: () => set({ endTime: Date.now() }),
  elapsedSeconds: () => {
    const { startTime, endTime } = get();
    if (!startTime) return 0;
    return Math.round(((endTime ?? Date.now()) - startTime) / 1000);
  },

  resetGame: () =>
    set({
      missions: initialMissions,
      budget: STARTING_BUDGET,
      activeMission: null,
      startTime: null,
      endTime: null,
      playerPos: [0, 0, 10],
      lastLeaderboardRank: null,
    }),

  playerPos: [0, 0, 10],
  setPlayerPos: (playerPos) => set({ playerPos }),

  lastLeaderboardRank: null,
  setLastLeaderboardRank: (lastLeaderboardRank) => set({ lastLeaderboardRank }),

  nearbyZoneId: null,
  setNearbyZoneId: (nearbyZoneId) => set({ nearbyZoneId }),

  paused: false,
  setPaused: (paused) => set({ paused }),

  finaleActive: false,
  setFinaleActive: (finaleActive) => set({ finaleActive }),
}));

export function getTotalScore(): number {
  return totalScore(useGameStore.getState().missions);
}
