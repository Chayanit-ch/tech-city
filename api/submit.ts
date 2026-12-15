import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getAdminDb, isServerFirebaseConfigured } from "./_lib/firebaseAdmin.js";
import { validateRoomCode, normalizeRoomCode, nicknameKey } from "../src/systems/validation.js";
import { pickRun } from "../src/systems/pickRun.js";
import { scoreDetective, scoreFuture, scorePlanner, scorePuzzle, totalScore } from "../src/systems/scoring.js";
import type {
  DetectiveAnswer,
  FutureAnswer,
  MissionState,
  PlannerAnswer,
  PuzzleAnswer,
} from "../src/types";

const MIN_WALL_MS = 60_000; // a full run can't plausibly finish in under a minute
const MAX_WALL_MS = 20 * 60_000; // or sit open for more than 20 minutes

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });
  if (!isServerFirebaseConfigured) return res.status(503).json({ error: "cloud leaderboard not configured" });

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body ?? {};
  const { roomCode, sessionId, answers, missionTimeSec } = body as {
    roomCode?: string;
    sessionId?: string;
    answers?: {
      planner?: PlannerAnswer;
      puzzle?: PuzzleAnswer;
      detective?: DetectiveAnswer;
      future?: FutureAnswer;
    };
    missionTimeSec?: number;
  };

  if (typeof roomCode !== "string" || !validateRoomCode(roomCode)) {
    return res.status(400).json({ error: "รหัสห้องไม่ถูกต้อง" });
  }
  if (typeof sessionId !== "string" || !sessionId) {
    return res.status(400).json({ error: "เซสชันไม่ถูกต้อง" });
  }

  const db = getAdminDb()!;
  const code = normalizeRoomCode(roomCode);
  const roomRef = db.collection("rooms").doc(code);
  const sessionRef = roomRef.collection("sessions").doc(sessionId);
  const sessionSnap = await sessionRef.get();
  if (!sessionSnap.exists) return res.status(404).json({ error: "ไม่พบเซสชันนี้" });

  const session = sessionSnap.data() as { nickname: string; seed: number; startedAt: number; submitted: boolean };
  if (session.submitted) return res.status(409).json({ error: "ส่งคะแนนไปแล้ว" });

  const wallMs = Date.now() - session.startedAt;
  if (wallMs < MIN_WALL_MS || wallMs > MAX_WALL_MS) {
    return res.status(400).json({ error: "เวลาเล่นไม่สมเหตุสมผล กรุณาลองใหม่" });
  }

  const run = pickRun(session.seed);

  const missionScores = {
    planner: scorePlanner(run.cityBrief, answers?.planner ?? { builtTypes: [] }),
    puzzle: scorePuzzle(answers?.puzzle ?? { matches: {} }),
    detective: scoreDetective(
      run.crisisCase,
      answers?.detective ?? { irrelevantClueId: null, causeId: null, solutionId: null }
    ),
    future: scoreFuture(run.dilemma, answers?.future ?? { planId: null, safeguardIds: [] }),
  };

  const asMissionState: MissionState = {
    planner: { completed: true, score: missionScores.planner, answer: { builtTypes: [] }, timeSec: 0 },
    puzzle: { completed: true, score: missionScores.puzzle, answer: { matches: {} }, timeSec: 0 },
    detective: {
      completed: true,
      score: missionScores.detective,
      answer: { irrelevantClueId: null, causeId: null, solutionId: null },
      timeSec: 0,
    },
    future: { completed: true, score: missionScores.future, answer: { planId: null, safeguardIds: [] }, timeSec: 0 },
  };
  const total = totalScore(asMissionState);
  const safeMissionTimeSec = Math.max(1, Math.min(1200, Number(missionTimeSec) || 0));

  await sessionRef.update({ submitted: true });

  const key = nicknameKey(session.nickname);
  const scoreRef = roomRef.collection("scores").doc(key);

  await db.runTransaction(async (tx) => {
    const existing = await tx.get(scoreRef);
    const prevRuns = existing.exists ? (existing.data()!.runs as number) ?? 0 : 0;
    const runs = prevRuns + 1;
    if (!existing.exists || total > (existing.data()!.totalScore as number)) {
      tx.set(scoreRef, {
        nickname: session.nickname,
        totalScore: total,
        missionScores,
        missionTimeSec: safeMissionTimeSec,
        runs,
        updatedAt: Date.now(),
      });
    } else {
      tx.update(scoreRef, { runs });
    }
  });

  const allScoresSnap = await roomRef.collection("scores").orderBy("totalScore", "desc").get();
  const rankIdx = allScoresSnap.docs.findIndex((d) => d.id === key);

  return res.status(200).json({ totalScore: total, missionScores, rank: rankIdx === -1 ? null : rankIdx + 1 });
}
