import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getAdminDb, isServerFirebaseConfigured } from "./_lib/firebaseAdmin.js";
import { verifyPlayerToken } from "./_lib/tokenAuth.js";
import { validateRoomCode, normalizeRoomCode } from "../src/systems/validation.js";
import { pickRun } from "../src/systems/pickRun.js";
import { scoreDetective, scoreFuture, scorePlanner, scorePuzzle } from "../src/systems/scoring.js";
import type { DetectiveAnswer, FutureAnswer, MissionId, PlannerAnswer, PuzzleAnswer } from "../src/types/index.js";

function scoreMission(missionId: MissionId, run: ReturnType<typeof pickRun>, answer: unknown): number {
  if (missionId === "planner") return scorePlanner(run.cityBrief, (answer as PlannerAnswer) ?? { builtTypes: [] });
  if (missionId === "puzzle") return scorePuzzle((answer as PuzzleAnswer) ?? { matches: {} });
  if (missionId === "detective")
    return scoreDetective(
      run.crisisCase,
      (answer as DetectiveAnswer) ?? { irrelevantClueId: null, causeId: null, solutionId: null }
    );
  return scoreFuture(run.dilemma, (answer as FutureAnswer) ?? { planId: null, safeguardIds: [] });
}

const VALID_MISSIONS: MissionId[] = ["planner", "puzzle", "detective", "future"];

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });
  if (!isServerFirebaseConfigured) return res.status(503).json({ error: "cloud leaderboard not configured" });

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body ?? {};
  const { roomCode, playerId, token, sessionId, missionId, answer } = body as {
    roomCode?: string;
    playerId?: string;
    token?: string;
    sessionId?: string;
    missionId?: string;
    answer?: unknown;
  };

  if (typeof roomCode !== "string" || !validateRoomCode(roomCode)) {
    return res.status(400).json({ error: "รหัสห้องไม่ถูกต้อง" });
  }
  if (typeof playerId !== "string" || !playerId) return res.status(400).json({ error: "ไม่พบผู้เล่น" });
  if (typeof sessionId !== "string" || !sessionId) return res.status(400).json({ error: "เซสชันไม่ถูกต้อง" });
  if (typeof missionId !== "string" || !VALID_MISSIONS.includes(missionId as MissionId)) {
    return res.status(400).json({ error: "ภารกิจไม่ถูกต้อง" });
  }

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
    submitted: boolean;
    missionAnswers?: Record<string, unknown>;
    missionScores?: Record<string, number>;
  };
  if (session.playerId !== playerId) return res.status(403).json({ error: "เซสชันไม่ตรงกับผู้เล่น" });
  if (session.submitted) return res.status(409).json({ error: "ส่งคะแนนไปแล้ว" });

  const run = pickRun(session.seed);
  const score = scoreMission(missionId as MissionId, run, answer);

  const missionAnswers = { ...(session.missionAnswers ?? {}), [missionId]: answer };
  const missionScores = { ...(session.missionScores ?? {}), [missionId]: score };
  await sessionRef.update({ missionAnswers, missionScores });

  const missionsDone = Object.keys(missionScores).length;
  const liveScore = Object.values(missionScores).reduce((a, b) => a + b, 0);
  await roomRef.collection("players").doc(playerId).set({ missionsDone, liveScore, lastSeen: Date.now() }, { merge: true });

  return res.status(200).json({ missionScore: score, missionsDone, liveScore });
}
