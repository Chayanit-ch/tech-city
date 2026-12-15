import { create } from "zustand";
import type {
  BuildingType,
  LeaderboardMode,
  MissionId,
  MissionState,
  RunContent,
  ScreenId,
} from "../types";
import { MISSION_ORDER } from "../types";
import { STARTING_BUDGET, findBuilding } from "../data/buildings";
import { SMART_PLOTS } from "../townkit";
import { KNOWLEDGE_CARDS } from "../data/knowledgeCards";
import {
  scoreDetective,
  scoreFuture,
  scorePlanner,
  scorePuzzle,
  totalScore,
} from "../systems/scoring";
import { pickRun, toRunContentIds } from "../systems/pickRun";
import { startSession, submitRun } from "../services/leaderboardService";
import {
  getLastRunIds,
  getSeenTutorials,
  getUnlockedTags,
  markTutorialSeen as persistTutorialSeen,
  setLastRunIds,
  unlockTags,
} from "../services/storageService";

function emptyMissions(): MissionState {
  return {
    planner: { completed: false, score: 0, answer: { builtTypes: [] }, timeSec: 0 },
    puzzle: { completed: false, score: 0, answer: { matches: {} }, timeSec: 0 },
    detective: { completed: false, score: 0, answer: { irrelevantClueId: null, causeId: null, solutionId: null }, timeSec: 0 },
    future: { completed: false, score: 0, answer: { planId: null, safeguardIds: [] }, timeSec: 0 },
  };
}

interface GameStore {
  screen: ScreenId;
  setScreen: (s: ScreenId) => void;

  nickname: string;
  setNickname: (n: string) => void;

  roomCode: string | null;
  setRoomCode: (code: string | null) => void;

  muted: boolean;
  toggleMuted: () => void;

  seenTutorials: MissionId[];
  markTutorialSeen: (id: MissionId) => void;

  activeMission: MissionId | null;
  setActiveMission: (m: MissionId | null) => void;

  leaderboardMode: LeaderboardMode;
  sessionId: string | null;
  seed: number | null;
  runContent: RunContent | null;

  missions: MissionState;
  budget: number;

  unlockedTags: string[];
  justUnlockedCardIds: string[];

  nextMissionId: () => MissionId | null;

  startNewRun: () => Promise<void>;

  toggleBuilding: (type: BuildingType) => void;
  confirmPlanner: () => void;

  setPuzzleGuess: (techId: string, applicationId: string) => boolean;
  confirmPuzzle: () => void;

  setDetectiveIrrelevant: (clueId: string) => void;
  setDetectiveCause: (causeId: string) => void;
  setDetectiveSolution: (solutionId: string) => void;
  confirmDetective: () => void;

  setFuturePlan: (planId: string) => void;
  toggleFutureSafeguard: (id: string) => void;
  confirmFuture: () => void;

  missionTimerStartedAt: number | null;
  startMissionTimer: () => void;
  pauseMissionTimer: (id: MissionId) => void;
  totalMissionTimeSec: () => number;

  startTime: number | null;
  endTime: number | null;
  endRun: () => void;
  wallClockSeconds: () => number;

  submitting: boolean;
  finalRank: number | null;
  finalScore: number | null;
  submitResult: () => Promise<void>;

  paused: boolean;
  setPaused: (p: boolean) => void;

  finaleActive: boolean;
  setFinaleActive: (v: boolean) => void;

  nearbyZoneId: MissionId | null;
  setNearbyZoneId: (id: MissionId | null) => void;

  autoWalkTarget: [number, number] | null;
  setAutoWalkTarget: (t: [number, number] | null) => void;

  lowPerfMode: boolean;
  setLowPerfMode: (v: boolean) => void;

  /** Set right after Mission 1 completes so the camera can fly to the new district. */
  cameraFlyTarget: { pos: [number, number, number]; startedAt: number } | null;
  setCameraFlyTarget: (t: { pos: [number, number, number]; startedAt: number } | null) => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  screen: "landing",
  setScreen: (screen) => set({ screen }),

  nickname: "",
  setNickname: (nickname) => set({ nickname }),

  roomCode: null,
  setRoomCode: (roomCode) => set({ roomCode }),

  muted: false,
  toggleMuted: () => set((s) => ({ muted: !s.muted })),

  seenTutorials: getSeenTutorials(),
  markTutorialSeen: (id) => {
    persistTutorialSeen(id);
    set((s) => ({ seenTutorials: s.seenTutorials.includes(id) ? s.seenTutorials : [...s.seenTutorials, id] }));
  },

  activeMission: null,
  setActiveMission: (activeMission) => set({ activeMission }),

  leaderboardMode: "local",
  sessionId: null,
  seed: null,
  runContent: null,

  missions: emptyMissions(),
  budget: STARTING_BUDGET,

  unlockedTags: getUnlockedTags(),
  justUnlockedCardIds: [],

  nextMissionId: () => {
    const { missions } = get();
    return MISSION_ORDER.find((id) => !missions[id].completed) ?? null;
  },

  startNewRun: async () => {
    const { roomCode, nickname } = get();
    const { mode, seed, sessionId } = await startSession(roomCode, nickname);
    const exclude = getLastRunIds() ?? undefined;
    const runContent = pickRun(seed, {
      cityBriefId: exclude?.cityBriefId,
      techIds: exclude?.techIds,
      crisisCaseId: exclude?.crisisCaseId,
      dilemmaId: exclude?.dilemmaId,
    });
    setLastRunIds(toRunContentIds(runContent));

    set({
      leaderboardMode: mode,
      seed,
      sessionId,
      runContent,
      missions: emptyMissions(),
      budget: STARTING_BUDGET,
      activeMission: null,
      justUnlockedCardIds: [],
      missionTimerStartedAt: null,
      startTime: Date.now(),
      endTime: null,
      finalRank: null,
      finalScore: null,
      paused: false,
      finaleActive: false,
    });
  },

  toggleBuilding: (type) =>
    set((s) => {
      const building = findBuilding(type);
      if (!building) return s;
      const current = s.missions.planner.answer.builtTypes;
      if (current.includes(type)) {
        return {
          budget: s.budget + building.cost,
          missions: {
            ...s.missions,
            planner: { ...s.missions.planner, answer: { builtTypes: current.filter((t) => t !== type) } },
          },
        };
      }
      if (s.budget < building.cost) return s;
      return {
        budget: s.budget - building.cost,
        missions: { ...s.missions, planner: { ...s.missions.planner, answer: { builtTypes: [...current, type] } } },
      };
    }),

  confirmPlanner: () => {
    const s = get();
    if (!s.runContent) return;
    const score = scorePlanner(s.runContent.cityBrief, s.missions.planner.answer);
    const solvedTypes = s.missions.planner.answer.builtTypes.filter((type) =>
      s.runContent!.cityBrief.problems.some((p) => p.solvedBy.includes(type))
    );
    const newlyUnlocked = unlockTags([...new Set(solvedTypes)]);
    const builtOrder: BuildingType[] = ["hospital", "school", "factory", "museum"];
    const firstBuilt = builtOrder.find((t) => s.missions.planner.answer.builtTypes.includes(t));
    const flyPos = firstBuilt ? SMART_PLOTS[firstBuilt] : null;
    set((state) => ({
      missions: { ...state.missions, planner: { ...state.missions.planner, completed: true, score } },
      unlockedTags: [...state.unlockedTags, ...newlyUnlocked],
      justUnlockedCardIds: [
        ...state.justUnlockedCardIds,
        ...KNOWLEDGE_CARDS.filter((c) => newlyUnlocked.includes(c.tag)).map((c) => c.id),
      ],
      cameraFlyTarget: flyPos
        ? { pos: [flyPos[0], flyPos[1], flyPos[2]] as [number, number, number], startedAt: Date.now() }
        : null,
    }));
  },

  setPuzzleGuess: (techId, applicationId) => {
    const s = get();
    const pair = s.runContent?.techPairs.find((t) => t.techId === techId);
    if (!pair) return false;
    const prevAttempts = s.missions.puzzle.answer.matches[techId]?.attempts ?? 0;
    const correct = pair.application.id === applicationId;
    set((state) => ({
      missions: {
        ...state.missions,
        puzzle: {
          ...state.missions.puzzle,
          answer: {
            matches: {
              ...state.missions.puzzle.answer.matches,
              [techId]: { applicationId, attempts: prevAttempts + 1, correct },
            },
          },
        },
      },
    }));
    return correct;
  },

  confirmPuzzle: () => {
    const s = get();
    const score = scorePuzzle(s.missions.puzzle.answer);
    const correctTechIds = Object.entries(s.missions.puzzle.answer.matches)
      .filter(([, v]) => v.correct)
      .map(([techId]) => techId);
    const newlyUnlocked = unlockTags(correctTechIds);
    set((state) => ({
      missions: { ...state.missions, puzzle: { ...state.missions.puzzle, completed: true, score } },
      unlockedTags: [...state.unlockedTags, ...newlyUnlocked],
      justUnlockedCardIds: [
        ...state.justUnlockedCardIds,
        ...KNOWLEDGE_CARDS.filter((c) => newlyUnlocked.includes(c.tag)).map((c) => c.id),
      ],
    }));
  },

  setDetectiveIrrelevant: (clueId) =>
    set((s) => ({
      missions: {
        ...s.missions,
        detective: {
          ...s.missions.detective,
          answer: {
            ...s.missions.detective.answer,
            irrelevantClueId: s.missions.detective.answer.irrelevantClueId === clueId ? null : clueId,
          },
        },
      },
    })),

  setDetectiveCause: (causeId) =>
    set((s) => ({
      missions: {
        ...s.missions,
        detective: { ...s.missions.detective, answer: { ...s.missions.detective.answer, causeId } },
      },
    })),

  setDetectiveSolution: (solutionId) =>
    set((s) => ({
      missions: {
        ...s.missions,
        detective: { ...s.missions.detective, answer: { ...s.missions.detective.answer, solutionId } },
      },
    })),

  confirmDetective: () => {
    const s = get();
    if (!s.runContent) return;
    const score = scoreDetective(s.runContent.crisisCase, s.missions.detective.answer);
    const newlyUnlocked = unlockTags([s.runContent.crisisCase.id]);
    set((state) => ({
      missions: { ...state.missions, detective: { ...state.missions.detective, completed: true, score } },
      unlockedTags: [...state.unlockedTags, ...newlyUnlocked],
      justUnlockedCardIds: [
        ...state.justUnlockedCardIds,
        ...KNOWLEDGE_CARDS.filter((c) => newlyUnlocked.includes(c.tag)).map((c) => c.id),
      ],
    }));
  },

  setFuturePlan: (planId) =>
    set((s) => ({
      missions: { ...s.missions, future: { ...s.missions.future, answer: { ...s.missions.future.answer, planId } } },
    })),

  toggleFutureSafeguard: (id) =>
    set((s) => {
      const current = s.missions.future.answer.safeguardIds;
      const safeguardIds = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
      return { missions: { ...s.missions, future: { ...s.missions.future, answer: { ...s.missions.future.answer, safeguardIds } } } };
    }),

  confirmFuture: () => {
    const s = get();
    if (!s.runContent) return;
    const score = scoreFuture(s.runContent.dilemma, s.missions.future.answer);
    const newlyUnlocked = unlockTags([s.runContent.dilemma.id]);
    set((state) => ({
      missions: { ...state.missions, future: { ...state.missions.future, completed: true, score } },
      unlockedTags: [...state.unlockedTags, ...newlyUnlocked],
      justUnlockedCardIds: [
        ...state.justUnlockedCardIds,
        ...KNOWLEDGE_CARDS.filter((c) => newlyUnlocked.includes(c.tag)).map((c) => c.id),
      ],
    }));
  },

  missionTimerStartedAt: null,
  startMissionTimer: () => set({ missionTimerStartedAt: Date.now() }),
  pauseMissionTimer: (id) =>
    set((s) => {
      if (!s.missionTimerStartedAt) return s;
      const elapsed = (Date.now() - s.missionTimerStartedAt) / 1000;
      return {
        missionTimerStartedAt: null,
        missions: { ...s.missions, [id]: { ...s.missions[id], timeSec: s.missions[id].timeSec + elapsed } },
      };
    }),
  totalMissionTimeSec: () => {
    const { missions } = get();
    return Math.round(
      missions.planner.timeSec + missions.puzzle.timeSec + missions.detective.timeSec + missions.future.timeSec
    );
  },

  startTime: null,
  endTime: null,
  endRun: () => set({ endTime: Date.now() }),
  wallClockSeconds: () => {
    const { startTime, endTime } = get();
    if (!startTime) return 0;
    return Math.round(((endTime ?? Date.now()) - startTime) / 1000);
  },

  submitting: false,
  finalRank: null,
  finalScore: null,
  submitResult: async () => {
    const s = get();
    if (!s.runContent) return;
    set({ submitting: true });
    const result = await submitRun({
      mode: s.leaderboardMode,
      roomCode: s.roomCode,
      sessionId: s.sessionId,
      nickname: s.nickname || "ผู้เล่นนิรนาม",
      run: s.runContent,
      missions: s.missions,
      missionTimeSec: s.totalMissionTimeSec(),
    });
    set({
      submitting: false,
      finalScore: result.totalScore,
      finalRank: result.rank,
      leaderboardMode: result.mode,
    });
  },

  paused: false,
  setPaused: (paused) => set({ paused }),

  finaleActive: false,
  setFinaleActive: (finaleActive) => set({ finaleActive }),

  nearbyZoneId: null,
  setNearbyZoneId: (nearbyZoneId) => set({ nearbyZoneId }),

  autoWalkTarget: null,
  setAutoWalkTarget: (autoWalkTarget) => set({ autoWalkTarget }),

  lowPerfMode: typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches,
  setLowPerfMode: (lowPerfMode) => set({ lowPerfMode }),

  cameraFlyTarget: null,
  setCameraFlyTarget: (cameraFlyTarget) => set({ cameraFlyTarget }),
}));

export function getTotalScore(): number {
  return totalScore(useGameStore.getState().missions);
}
