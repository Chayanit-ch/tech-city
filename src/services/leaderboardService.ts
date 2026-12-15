import type {
  DetectiveAnswer,
  FutureAnswer,
  LeaderboardEntry,
  LeaderboardMode,
  MissionState,
  PlannerAnswer,
  PuzzleAnswer,
  RunContent,
} from "../types";
import { addLocalScore, getLocalLeaderboard, getLocalRank } from "./storageService";
import { isFirebaseConfigured, getDb } from "./firebase";
import { pickRun } from "../systems/pickRun";
import { scoreDetective, scoreFuture, scorePlanner, scorePuzzle, totalScore } from "../systems/scoring";
import { randomSeed } from "../systems/rng";

/** Whether THIS browser has client Firebase config baked in at build time. */
export const cloudIntended: boolean = isFirebaseConfigured;

export interface StartSessionResult {
  mode: LeaderboardMode;
  seed: number;
  sessionId: string | null;
  error?: string;
}

export async function startSession(roomCode: string | null, nickname: string): Promise<StartSessionResult> {
  if (roomCode && cloudIntended) {
    try {
      const res = await fetch("/api/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomCode, nickname }),
      });
      const data = await res.json();
      if (res.ok) {
        return { mode: "cloud", seed: data.seed, sessionId: data.sessionId };
      }
      return { mode: "local", seed: randomSeed(), sessionId: null, error: data.error };
    } catch {
      return { mode: "local", seed: randomSeed(), sessionId: null, error: "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้" };
    }
  }
  return { mode: "local", seed: randomSeed(), sessionId: null };
}

export interface SubmitParams {
  mode: LeaderboardMode;
  roomCode: string | null;
  sessionId: string | null;
  nickname: string;
  run: RunContent;
  missions: MissionState;
  missionTimeSec: number;
}

export interface SubmitResult {
  totalScore: number;
  missionScores: Record<string, number>;
  rank: number | null;
  mode: LeaderboardMode;
}

function computeLocalMissionScores(run: RunContent, missions: MissionState) {
  return {
    planner: scorePlanner(run.cityBrief, missions.planner.answer as PlannerAnswer),
    puzzle: scorePuzzle(missions.puzzle.answer as PuzzleAnswer),
    detective: scoreDetective(run.crisisCase, missions.detective.answer as DetectiveAnswer),
    future: scoreFuture(run.dilemma, missions.future.answer as FutureAnswer),
  };
}

export async function submitRun(params: SubmitParams): Promise<SubmitResult> {
  const { mode, roomCode, sessionId, nickname, run, missions, missionTimeSec } = params;

  if (mode === "cloud" && roomCode && sessionId) {
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode,
          sessionId,
          answers: {
            planner: missions.planner.answer,
            puzzle: missions.puzzle.answer,
            detective: missions.detective.answer,
            future: missions.future.answer,
          },
          missionTimeSec,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        return { totalScore: data.totalScore, missionScores: data.missionScores, rank: data.rank, mode: "cloud" };
      }
    } catch {
      // fall through to local
    }
  }

  const missionScores = computeLocalMissionScores(run, missions);
  const total = totalScore({
    planner: { ...missions.planner, score: missionScores.planner },
    puzzle: { ...missions.puzzle, score: missionScores.puzzle },
    detective: { ...missions.detective, score: missionScores.detective },
    future: { ...missions.future, score: missionScores.future },
  });
  const saved = addLocalScore({
    nickname,
    score: total,
    timeSeconds: missionTimeSec,
    missionScores,
  });
  const rank = getLocalRank(saved.id);
  return { totalScore: total, missionScores, rank, mode: "local" };
}

export function subscribeLeaderboard(
  roomCode: string | null,
  callback: (entries: LeaderboardEntry[]) => void,
  topN = 10
): () => void {
  if (roomCode && cloudIntended) {
    let unsub: (() => void) | null = null;
    let cancelled = false;
    getDb().then(async (db) => {
      if (cancelled) return;
      if (!db) {
        callback(getLocalLeaderboard().slice(0, topN));
        return;
      }
      try {
        const { collection, onSnapshot, orderBy, query, limit: fsLimit } = await import("firebase/firestore");
        const q = query(
          collection(db, "rooms", roomCode, "scores"),
          orderBy("totalScore", "desc"),
          fsLimit(topN)
        );
        unsub = onSnapshot(
          q,
          (snap) => {
            const entries: LeaderboardEntry[] = snap.docs.map((d) => {
              const data = d.data() as Record<string, unknown>;
              return {
                id: d.id,
                nickname: String(data.nickname ?? "?"),
                score: Number(data.totalScore ?? 0),
                timeSeconds: Number(data.missionTimeSec ?? 0),
                createdAt: Number(data.updatedAt ?? 0),
                runs: Number(data.runs ?? 1),
              };
            });
            entries.sort((a, b) => b.score - a.score || a.timeSeconds - b.timeSeconds);
            callback(entries);
          },
          () => callback(getLocalLeaderboard().slice(0, topN))
        );
      } catch {
        callback(getLocalLeaderboard().slice(0, topN));
      }
    });
    return () => {
      cancelled = true;
      unsub?.();
    };
  }
  callback(getLocalLeaderboard().slice(0, topN));
  return () => {};
}

export function leaderboardModeFor(roomCode: string | null): LeaderboardMode {
  return roomCode && cloudIntended ? "cloud" : "local";
}

export { pickRun };
