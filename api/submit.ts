import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getAdminDb, isServerFirebaseConfigured } from "./_lib/firebaseAdmin.js";
import { verifyPlayerToken } from "./_lib/tokenAuth.js";
import { validateRoomCode, normalizeRoomCode } from "../src/systems/validation.js";
import { pickRun } from "../src/systems/pickRun.js";
import { scoreDetective, scoreFuture, scorePlanner, scorePuzzle } from "../src/systems/scoring.js";
import { compareByScore, type ScoredPlayer } from "../src/systems/leaderboard.js";
import type { DetectiveAnswer, FutureAnswer, PlannerAnswer, PuzzleAnswer } from "../src/types/index.js";

const MIN_WALL_MS = 60_000; // a full run can't plausibly finish in under a minute
const MAX_WALL_MS = 20 * 60_000; // or sit open for more than 20 minutes

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });
  if (!isServerFirebaseConfigured) return res.status(503).json({ error: "cloud leaderboard not configured" });

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body ?? {};
  const { roomCode, playerId, token, sessionId, missionTimeSec } = body as {
    roomCode?: string;
    playerId?: string;
    token?: string;
    sessionId?: string;
    missionTimeSec?: number;
  };

  if (typeof roomCode !== "string" || !validateRoomCode(roomCode)) {
    return res.status(400).json({ error: "รหัสห้องไม่ถูกต้อง" });
  }
  if (typeof playerId !== "string" || !playerId) return res.status(400).json({ error: "ไม่พบผู้เล่น" });
  if (typeof sessionId !== "string" || !sessionId) return res.status(400).json({ error: "เซสชันไม่ถูกต้อง" });

  const db = getAdminDb()!;
  const code = normalizeRoomCode(roomCode);
  const ok = await verifyPlayerToken(db, code, playerId, String(token ?? ""));
  if (!ok) return res.status(401).json({ error: "เซสชันไม่ถูกต้อง" });

  const roomRef = db.collection("rooms").doc(code);
  const sessionRef = roomRef.collection("sessions").doc(sessionId);
  const sessionSnap = await sessionRef.get();
  if (!sessionSnap.exists) return res.status(404).json({ error: "ไม่พบเซสชันนี้" });

  const session = sessionSnap.data() as {
    playerId: string;
    seed: number;
    startedAt: number;
    submitted: boolean;
    missionAnswers?: Record<string, unknown>;
  };
  if (session.playerId !== playerId) return res.status(403).json({ error: "เซสชันไม่ตรงกับผู้เล่น" });
  if (session.submitted) return res.status(409).json({ error: "ส่งคะแนนไปแล้ว" });

  const wallMs = Date.now() - session.startedAt;
  if (wallMs < MIN_WALL_MS || wallMs > MAX_WALL_MS) {
    return res.status(400).json({ error: "เวลาเล่นไม่สมเหตุสมผล กรุณาลองใหม่" });
  }

  const run = pickRun(session.seed);
  const answers = session.missionAnswers ?? {};

  const missionScores = {
    planner: scorePlanner(run.cityBrief, (answers.planner as PlannerAnswer) ?? { builtTypes: [] }),
    puzzle: scorePuzzle((answers.puzzle as PuzzleAnswer) ?? { matches: {} }),
    detective: scoreDetective(
      run.crisisCase,
      (answers.detective as DetectiveAnswer) ?? { irrelevantClueId: null, causeId: null, solutionId: null }
    ),
    future: scoreFuture(run.dilemma, (answers.future as FutureAnswer) ?? { planId: null, safeguardIds: [] }),
  };
  const total = missionScores.planner + missionScores.puzzle + missionScores.detective + missionScores.future;
  const safeMissionTimeSec = Math.max(1, Math.min(1200, Number(missionTimeSec) || 0));

  await sessionRef.update({ submitted: true });

  const playerRef = roomRef.collection("players").doc(playerId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(playerRef);
    const prev = snap.data() as { bestScore?: number; runs?: number } | undefined;
    const runs = (prev?.runs ?? 0) + 1;
    const isBest = !prev?.bestScore || total > prev.bestScore;
    tx.set(
      playerRef,
      {
        state: "finished",
        liveScore: total,
        missionsDone: 4,
        runs,
        lastSeen: Date.now(),
        ...(isBest ? { bestScore: total, bestTimeSec: safeMissionTimeSec, bestMissionScores: missionScores } : {}),
      },
      { merge: true }
    );
  });

  // Rank with the exact same displayScore/compareByScore rule /screen and
  // /host use — a plain Firestore orderBy("bestScore") would rank this
  // player correctly (they just finished) but ignore every other player's
  // in-progress liveScore, disagreeing with what the projector was showing
  // a moment earlier.
  const playersSnap = await roomRef.collection("players").get();
  const ranked = playersSnap.docs
    .map((d) => ({ id: d.id, ...(d.data() as ScoredPlayer) }))
    .sort(compareByScore);
  const rankIdx = ranked.findIndex((p) => p.id === playerId);

  return res.status(200).json({
    totalScore: total,
    missionScores,
    rank: rankIdx === -1 ? null : rankIdx + 1,
    total: ranked.length,
  });
}
