import { create } from "zustand";
import type {
  Avatar,
  BuildingType,
  LeaderboardMode,
  MissionId,
  MissionState,
  RunContent,
  RushAnswer,
  ScreenId,
} from "../types";
import { MISSION_ORDER } from "../types";
import { STARTING_BUDGET, findBuilding } from "../data/buildings";
import { SMART_PLOTS } from "../townkit";
import { KNOWLEDGE_CARDS } from "../data/knowledgeCards";
import { DEFAULT_AVATAR } from "../data/avatarPresets";
import {
  scoreDetective,
  scoreFuture,
  scorePlanner,
  scorePuzzle,
  scoreRush,
  totalScore,
} from "../systems/scoring";
import { pickRun, toRunContentIds } from "../systems/pickRun";
import {
  joinCheck,
  joinRoom as apiJoinRoom,
  startRoomSession,
  reportProgress,
  submitRoomRun,
  type JoinCheckResult,
  type ProgressResult,
} from "../services/roomApi";
import {
  getAudioPrefs,
  setAudioPrefs,
  getLastRunIds,
  getRoomSession,
  getSavedAvatar,
  setSavedAvatar,
  getSeenTutorials,
  getUnlockedTags,
  markTutorialSeen as persistTutorialSeen,
  addLocalScore,
  getLocalRank,
  setLastRunIds,
  setRoomSession,
  getPendingSubmit,
  setPendingSubmit,
  getPendingProgress,
  setPendingProgress,
  unlockTags,
  type PendingSubmit,
} from "../services/storageService";

function emptyRushAnswer(): RushAnswer {
  return { tf: {}, sortBins: {}, posnegBins: {}, oddChoice: {} };
}

function emptyMissions(): MissionState {
  return {
    planner: { completed: false, score: 0, answer: { builtTypes: [] }, timeSec: 0 },
    puzzle: { completed: false, score: 0, answer: { matches: {} }, timeSec: 0 },
    detective: { completed: false, score: 0, answer: { irrelevantClueId: null, causeId: null, solutionId: null }, timeSec: 0 },
    future: { completed: false, score: 0, answer: { planId: null, safeguardIds: [] }, timeSec: 0 },
    rush: { completed: false, score: 0, answer: emptyRushAnswer(), timeSec: 0 },
  };
}

interface GameStore {
  screen: ScreenId;
  setScreen: (s: ScreenId) => void;

  nickname: string;
  setNickname: (n: string) => void;

  roomCode: string | null;
  setRoomCode: (code: string | null) => void;

  avatar: Avatar;
  setAvatar: (avatar: Avatar) => void;

  playerId: string | null;
  playerToken: string | null;

  joinError: string | null;
  joinBusy: boolean;
  checkRoomCode: (code: string) => Promise<JoinCheckResult | null>;
  joinRoomWithProfile: (nickname: string, avatar: Avatar) => Promise<boolean>;
  restoreRoomSession: () => void;
  leaveRoom: () => void;

  /** True once this client has been routed into the end-of-game reveal for the room's current endedAt — lets other screens know to return there instead of "game". Reset when a new round starts. */
  roomEndedSeen: boolean;
  setRoomEndedSeen: (seen: boolean) => void;

  toastMessage: string | null;
  showToast: (message: string) => void;

  roomGameStarting: boolean;
  startRoomGame: () => Promise<boolean>;

  /** Which mission (if any) is currently waiting on its /api/progress response. */
  missionSaving: MissionId | null;
  /** Set when the last /api/progress call failed — cleared on a successful retry. */
  progressError: string | null;
  retryPendingProgress: () => Promise<void>;
  /** Debug-only (?debug=1): what the client itself computed, kept even after the server overwrites missions[id].score. */
  localMissionScores: Partial<Record<MissionId, number>>;
  /** Debug-only (?debug=1): the raw last /api/progress response per mission. */
  lastProgressResponses: Partial<Record<MissionId, ProgressResult>>;

  submitError: string | null;
  retryPendingSubmit: () => Promise<void>;

  /** Sound-effects muted. */
  muted: boolean;
  toggleMuted: () => void;

  /** Music muted — separate toggle from SFX. */
  musicMuted: boolean;
  toggleMusicMuted: () => void;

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

  startSoloRun: () => void;

  toggleBuilding: (type: BuildingType) => void;
  confirmPlanner: () => Promise<void>;

  setPuzzleGuess: (techId: string, applicationId: string) => boolean;
  confirmPuzzle: () => Promise<void>;

  setDetectiveIrrelevant: (clueId: string) => void;
  setDetectiveCause: (causeId: string) => void;
  setDetectiveSolution: (solutionId: string) => void;
  confirmDetective: () => Promise<void>;

  setFuturePlan: (planId: string) => void;
  toggleFutureSafeguard: (id: string) => void;
  confirmFuture: () => Promise<void>;

  /** Knowledge Rush builds its answer locally (fast-paced, no need to touch the store on every swipe) and commits it all at once here, same as the other missions' confirm* actions. */
  confirmRush: (answer: RushAnswer, timeSec: number) => Promise<void>;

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
  finalTotal: number | null;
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

/**
 * Room mode only: reports one mission's answer to the server and returns its
 * authoritative score. The server is the source of truth here — the caller
 * must overwrite its local score with the returned `missionScore` rather
 * than trusting its own calculation (the two can legitimately differ: the
 * server re-derives the run from the seed and scores against that). Returns
 * null for solo mode (nothing to report) or if the request failed — on
 * failure `progressError` is set and the attempt is queued for retry.
 */
async function reportProgressFor(missionId: MissionId, answer: unknown): Promise<ProgressResult | null> {
  const s = useGameStore.getState();
  if (!s.playerId || !s.playerToken || !s.roomCode || !s.sessionId) return null;
  const { roomCode, playerId, playerToken, sessionId } = s;
  useGameStore.setState({ missionSaving: missionId, progressError: null });
  const result = await reportProgress(roomCode, playerId, playerToken, sessionId, missionId, answer);
  if (result.ok) {
    const pending = getPendingProgress();
    if (pending && pending.missionId === missionId && pending.sessionId === sessionId) setPendingProgress(null);
    useGameStore.setState((state) => ({
      missionSaving: null,
      progressError: null,
      lastProgressResponses: { ...state.lastProgressResponses, [missionId]: result.data },
    }));
    return result.data;
  }
  setPendingProgress({ roomCode, playerId, playerToken, sessionId, missionId, answer });
  useGameStore.setState({ missionSaving: null, progressError: result.error });
  return null;
}

export const useGameStore = create<GameStore>((set, get) => ({
  screen: "landing",
  setScreen: (screen) => set({ screen }),

  nickname: "",
  setNickname: (nickname) => set({ nickname }),

  roomCode: null,
  setRoomCode: (roomCode) => set({ roomCode }),

  avatar: getSavedAvatar() ?? DEFAULT_AVATAR,
  setAvatar: (avatar) => {
    setSavedAvatar(avatar);
    set({ avatar });
  },

  playerId: null,
  playerToken: null,

  joinError: null,
  joinBusy: false,

  checkRoomCode: async (code) => {
    const result = await joinCheck(code);
    if (!result.ok) {
      set({ joinError: result.error });
      return null;
    }
    set({ joinError: null });
    return result.data;
  },

  joinRoomWithProfile: async (nickname, avatar) => {
    const { roomCode } = get();
    if (!roomCode) {
      set({ joinError: "ไม่พบรหัสห้อง" });
      return false;
    }
    set({ joinBusy: true, joinError: null });
    const result = await apiJoinRoom(roomCode, nickname, avatar);
    set({ joinBusy: false });
    if (!result.ok) {
      set({ joinError: result.error });
      return false;
    }
    set({
      nickname: result.data.nickname,
      playerId: result.data.playerId,
      playerToken: result.data.playerToken,
      leaderboardMode: "cloud",
    });
    setRoomSession({
      roomCode,
      playerId: result.data.playerId,
      playerToken: result.data.playerToken,
      nickname: result.data.nickname,
    });
    return true;
  },

  restoreRoomSession: () => {
    const saved = getRoomSession();
    if (!saved) return;
    set({
      roomCode: saved.roomCode,
      playerId: saved.playerId,
      playerToken: saved.playerToken,
      nickname: saved.nickname,
      leaderboardMode: "cloud",
    });
  },

  leaveRoom: () => {
    setRoomSession(null);
    set({ roomCode: null, playerId: null, playerToken: null, leaderboardMode: "local", joinError: null, roomEndedSeen: false });
  },

  roomEndedSeen: false,
  setRoomEndedSeen: (roomEndedSeen) => set({ roomEndedSeen }),

  toastMessage: null,
  showToast: (message) => {
    set({ toastMessage: message });
    window.setTimeout(() => {
      if (useGameStore.getState().toastMessage === message) set({ toastMessage: null });
    }, 3000);
  },

  roomGameStarting: false,
  startRoomGame: async () => {
    const { roomCode, playerId, playerToken } = get();
    if (!roomCode || !playerId || !playerToken) return false;
    set({ roomGameStarting: true, joinError: null });
    const result = await startRoomSession(roomCode, playerId, playerToken);
    set({ roomGameStarting: false });
    if (!result.ok) {
      set({ joinError: result.error });
      return false;
    }
    const { seed, sessionId } = result.data;
    // Room mode: NEVER pass an exclude list here. The server independently
    // re-derives this same run from nothing but the seed (api/progress.ts,
    // api/submit.ts both call pickRun(seed) with no exclude) to score
    // missions authoritatively — if the client excluded different content
    // than the server, the two pickRun() calls consume the shared RNG
    // stream differently and diverge from the tech-pair pick onward, so the
    // server ends up scoring against a *different* crisis case/dilemma than
    // what the player actually saw (this was the root cause of missions 3
    // and 4 always scoring 0 server-side after a player's first run).
    const runContent = pickRun(seed);
    setLastRunIds(toRunContentIds(runContent));
    set({
      leaderboardMode: "cloud",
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
      finalTotal: null,
      submitError: null,
      paused: false,
      finaleActive: false,
      roomEndedSeen: false,
    });
    return true;
  },

  missionSaving: null,
  progressError: null,
  localMissionScores: {},
  lastProgressResponses: {},
  retryPendingProgress: async () => {
    const pending = getPendingProgress();
    if (!pending) return;
    set({ missionSaving: pending.missionId, progressError: null });
    const result = await reportProgress(
      pending.roomCode,
      pending.playerId,
      pending.playerToken,
      pending.sessionId,
      pending.missionId,
      pending.answer
    );
    if (result.ok) {
      setPendingProgress(null);
      set((state) => ({
        missionSaving: null,
        progressError: null,
        missions: {
          ...state.missions,
          [pending.missionId]: { ...state.missions[pending.missionId], score: result.data.missionScore },
        },
      }));
    } else {
      set({ missionSaving: null, progressError: result.error });
    }
  },

  submitError: null,
  retryPendingSubmit: async () => {
    const pending = getPendingSubmit();
    if (!pending) return;
    const result = await submitRoomRun(
      pending.roomCode,
      pending.playerId,
      pending.playerToken,
      pending.sessionId,
      pending.missionTimeSec
    );
    if (result.ok) {
      setPendingSubmit(null);
      set({
        submitting: false,
        submitError: null,
        finalScore: result.data.totalScore,
        finalRank: result.data.rank,
        finalTotal: result.data.total,
      });
    }
  },

  muted: getAudioPrefs().sfxMuted,
  toggleMuted: () =>
    set((s) => {
      const muted = !s.muted;
      setAudioPrefs({ sfxMuted: muted, musicMuted: s.musicMuted });
      return { muted };
    }),

  musicMuted: getAudioPrefs().musicMuted,
  toggleMusicMuted: () =>
    set((s) => {
      const musicMuted = !s.musicMuted;
      setAudioPrefs({ sfxMuted: s.muted, musicMuted });
      return { musicMuted };
    }),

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

  startSoloRun: () => {
    const seed = Math.floor(Math.random() * 2 ** 31);
    const exclude = getLastRunIds() ?? undefined;
    const runContent = pickRun(seed, {
      cityBriefId: exclude?.cityBriefId,
      techIds: exclude?.techIds,
      crisisCaseId: exclude?.crisisCaseId,
      dilemmaId: exclude?.dilemmaId,
    });
    setLastRunIds(toRunContentIds(runContent));
    set({
      leaderboardMode: "local",
      seed,
      sessionId: null,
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
      finalTotal: null,
      submitError: null,
      paused: false,
      finaleActive: false,
      roomEndedSeen: false,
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

  confirmPlanner: async () => {
    const s = get();
    if (!s.runContent) return;
    const localScore = scorePlanner(s.runContent.cityBrief, s.missions.planner.answer);
    const solvedTypes = s.missions.planner.answer.builtTypes.filter((type) =>
      s.runContent!.cityBrief.problems.some((p) => p.solvedBy.includes(type))
    );
    const newlyUnlocked = unlockTags([...new Set(solvedTypes)]);
    const builtOrder: BuildingType[] = ["hospital", "school", "factory", "museum"];
    const firstBuilt = builtOrder.find((t) => s.missions.planner.answer.builtTypes.includes(t));
    const flyPos = firstBuilt ? SMART_PLOTS[firstBuilt] : null;
    set((state) => ({
      missions: { ...state.missions, planner: { ...state.missions.planner, completed: true, score: localScore } },
      unlockedTags: [...state.unlockedTags, ...newlyUnlocked],
      justUnlockedCardIds: [
        ...state.justUnlockedCardIds,
        ...KNOWLEDGE_CARDS.filter((c) => newlyUnlocked.includes(c.tag)).map((c) => c.id),
      ],
      cameraFlyTarget: flyPos
        ? { pos: [flyPos[0], flyPos[1], flyPos[2]] as [number, number, number], startedAt: Date.now() }
        : null,
      localMissionScores: { ...state.localMissionScores, planner: localScore },
    }));
    if (s.leaderboardMode === "cloud") {
      const result = await reportProgressFor("planner", s.missions.planner.answer);
      // Room mode: the server is authoritative — it may legitimately score
      // this differently from the client (e.g. it re-derives the run from
      // the seed independently), so the displayed score always ends up as
      // whatever the server returned, not the local calculation above.
      if (result) {
        set((state) => ({
          missions: { ...state.missions, planner: { ...state.missions.planner, score: result.missionScore } },
        }));
      }
    }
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

  confirmPuzzle: async () => {
    const s = get();
    const localScore = scorePuzzle(s.missions.puzzle.answer);
    const correctTechIds = Object.entries(s.missions.puzzle.answer.matches)
      .filter(([, v]) => v.correct)
      .map(([techId]) => techId);
    const newlyUnlocked = unlockTags(correctTechIds);
    set((state) => ({
      missions: { ...state.missions, puzzle: { ...state.missions.puzzle, completed: true, score: localScore } },
      unlockedTags: [...state.unlockedTags, ...newlyUnlocked],
      justUnlockedCardIds: [
        ...state.justUnlockedCardIds,
        ...KNOWLEDGE_CARDS.filter((c) => newlyUnlocked.includes(c.tag)).map((c) => c.id),
      ],
      localMissionScores: { ...state.localMissionScores, puzzle: localScore },
    }));
    if (s.leaderboardMode === "cloud") {
      const result = await reportProgressFor("puzzle", get().missions.puzzle.answer);
      if (result) {
        set((state) => ({
          missions: { ...state.missions, puzzle: { ...state.missions.puzzle, score: result.missionScore } },
        }));
      }
    }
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

  confirmDetective: async () => {
    const s = get();
    if (!s.runContent) return;
    const localScore = scoreDetective(s.runContent.crisisCase, s.missions.detective.answer);
    const newlyUnlocked = unlockTags([s.runContent.crisisCase.id]);
    set((state) => ({
      missions: { ...state.missions, detective: { ...state.missions.detective, completed: true, score: localScore } },
      unlockedTags: [...state.unlockedTags, ...newlyUnlocked],
      justUnlockedCardIds: [
        ...state.justUnlockedCardIds,
        ...KNOWLEDGE_CARDS.filter((c) => newlyUnlocked.includes(c.tag)).map((c) => c.id),
      ],
      localMissionScores: { ...state.localMissionScores, detective: localScore },
    }));
    if (s.leaderboardMode === "cloud") {
      const result = await reportProgressFor("detective", s.missions.detective.answer);
      if (result) {
        set((state) => ({
          missions: { ...state.missions, detective: { ...state.missions.detective, score: result.missionScore } },
        }));
      }
    }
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

  confirmFuture: async () => {
    const s = get();
    if (!s.runContent) return;
    const localScore = scoreFuture(s.runContent.dilemma, s.missions.future.answer);
    const newlyUnlocked = unlockTags([s.runContent.dilemma.id]);
    set((state) => ({
      missions: { ...state.missions, future: { ...state.missions.future, completed: true, score: localScore } },
      unlockedTags: [...state.unlockedTags, ...newlyUnlocked],
      justUnlockedCardIds: [
        ...state.justUnlockedCardIds,
        ...KNOWLEDGE_CARDS.filter((c) => newlyUnlocked.includes(c.tag)).map((c) => c.id),
      ],
      localMissionScores: { ...state.localMissionScores, future: localScore },
    }));
    if (s.leaderboardMode === "cloud") {
      const result = await reportProgressFor("future", s.missions.future.answer);
      if (result) {
        set((state) => ({
          missions: { ...state.missions, future: { ...state.missions.future, score: result.missionScore } },
        }));
      }
    }
  },

  confirmRush: async (answer, timeSec) => {
    const s = get();
    if (!s.runContent) return;
    const localScore = scoreRush(s.runContent.rush, answer);
    set((state) => ({
      missions: { ...state.missions, rush: { ...state.missions.rush, completed: true, score: localScore, answer, timeSec } },
      localMissionScores: { ...state.localMissionScores, rush: localScore },
    }));
    if (s.leaderboardMode === "cloud") {
      const result = await reportProgressFor("rush", answer);
      if (result) {
        set((state) => ({
          missions: { ...state.missions, rush: { ...state.missions.rush, score: result.missionScore } },
        }));
      }
    }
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
      missions.planner.timeSec +
        missions.puzzle.timeSec +
        missions.detective.timeSec +
        missions.future.timeSec +
        missions.rush.timeSec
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
  finalTotal: null,
  finalScore: null,
  submitResult: async () => {
    const s = get();
    if (!s.runContent) return;
    set({ submitting: true, submitError: null });

    if (s.leaderboardMode === "cloud" && s.roomCode && s.playerId && s.playerToken && s.sessionId) {
      const missionTimeSec = s.totalMissionTimeSec();
      const result = await submitRoomRun(s.roomCode, s.playerId, s.playerToken, s.sessionId, missionTimeSec);
      if (result.ok) {
        setPendingSubmit(null);
        set({
          submitting: false,
          finalScore: result.data.totalScore,
          finalRank: result.data.rank,
          finalTotal: result.data.total,
        });
        return;
      }
      // Never silently fall back to local inside a room — queue for retry and surface the error.
      const pending: PendingSubmit = {
        roomCode: s.roomCode,
        playerId: s.playerId,
        playerToken: s.playerToken,
        sessionId: s.sessionId,
        missionTimeSec,
      };
      setPendingSubmit(pending);
      set({ submitting: false, submitError: result.error });
      return;
    }

    const total = totalScore(s.missions);
    const saved = addLocalScore({
      nickname: s.nickname || "ผู้เล่นนิรนาม",
      score: total,
      timeSeconds: s.totalMissionTimeSec(),
      missionScores: {
        planner: s.missions.planner.score,
        puzzle: s.missions.puzzle.score,
        detective: s.missions.detective.score,
        future: s.missions.future.score,
        rush: s.missions.rush.score,
      },
    });
    const rank = getLocalRank(saved.id);
    set({ submitting: false, finalScore: total, finalRank: rank, finalTotal: null });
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
