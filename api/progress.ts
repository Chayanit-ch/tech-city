import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getAdminDb, isServerFirebaseConfigured } from "./_lib/firebaseAdmin.js";
import { verifyPlayerToken } from "./_lib/tokenAuth.js";
import { validateRoomCode, normalizeRoomCode } from "../src/systems/validation.js";
import { validateAnswer } from "../src/systems/answerSchemas.js";
import { pickRun } from "../src/systems/pickRun.js";
import { scoreDetective, scoreFuture, scorePlanner, scorePuzzle, scoreRush } from "../src/systems/scoring.js";
import { computeItemHits } from "../src/systems/itemStats.js";
import { MISSION_ORDER } from "../src/types/index.js";
import type { DetectiveAnswer, FutureAnswer, MissionId, PlannerAnswer, PuzzleAnswer, RushAnswer } from "../src/types/index.js";

function scoreMission(missionId: MissionId, run: ReturnType<typeof pickRun>, answer: unknown): number {
  if (missionId === "planner") return scorePlanner(run.cityBrief, answer as PlannerAnswer);
  if (missionId === "puzzle") return scorePuzzle(answer as PuzzleAnswer);
  if (missionId === "detective") return scoreDetective(run.crisisCase, answer as DetectiveAnswer);
  if (missionId === "rush") return scoreRush(run.rush, answer as RushAnswer);
  return scoreFuture(run.dilemma, answer as FutureAnswer);
}

const VALID_MISSIONS: MissionId[] = MISSION_ORDER;

class HandledError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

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

  const validation = validateAnswer(missionId as MissionId, answer);
  if (!validation.ok) {
    return res.status(400).json({
      error: `คำตอบของภารกิจไม่ถูกต้อง (${validation.error.field}): ${validation.error.message}`,
      field: validation.error.field,
    });
  }

  const db = getAdminDb()!;
  const code = normalizeRoomCode(roomCode);
  const ok = await verifyPlayerToken(db, code, playerId, String(token ?? ""));
  if (!ok) return res.status(401).json({ error: "เซสชันไม่ถูกต้อง" });

  const roomRef = db.collection("rooms").doc(code);
  const sessionRef = roomRef.collection("sessions").doc(sessionId);
  const playerRef = roomRef.collection("players").doc(playerId);

  try {
    // Read, score, and write the session + player docs atomically so two
    // concurrent /api/progress calls for the same session (e.g. a retried
    // request after a flaky connection) can never produce a liveScore that
    // reflects only one of the two writes.
    const itemStatsCol = roomRef.collection("itemStats");

    const result = await db.runTransaction(async (tx) => {
      // Firestore transactions require every read to happen before any
      // write — so the itemStats refs/snaps (which depend on `run`, which
      // depends on `session`) must all be read here, before the session/
      // player/itemStats writes later in this callback.
      const sessionSnap = await tx.get(sessionRef);
      if (!sessionSnap.exists) throw new HandledError(404, "ไม่พบเซสชันนี้");
      const session = sessionSnap.data() as {
        playerId: string;
        seed: number;
        submitted: boolean;
        missionAnswers?: Record<string, unknown>;
        missionScores?: Record<string, number>;
      };
      if (session.playerId !== playerId) throw new HandledError(403, "เซสชันไม่ตรงกับผู้เล่น");
      if (session.submitted) throw new HandledError(409, "ส่งคะแนนไปแล้ว");

      const playerSnap = await tx.get(playerRef);
      const player = playerSnap.data() as { statsSessionId?: string | null } | undefined;

      // Deterministic from the seed alone — no exclude list, so this always
      // reproduces exactly the run the client displayed (see gameStore.ts's
      // startRoomGame for why an exclude list must never be passed here).
      const run = pickRun(session.seed);
      const score = scoreMission(missionId as MissionId, run, validation.data);

      // Idempotent per (sessionId, missionId): re-submitting the same
      // mission just overwrites its entry with a freshly recomputed score,
      // then missionsDone/liveScore are rebuilt from scratch from the full
      // map — never incremented — so a duplicate or retried call can't
      // double-count. Missions may be completed in any order since each
      // entry is independently keyed by its own missionId.
      const alreadyRecordedThisMission = session.missionScores?.[missionId] !== undefined;
      const missionAnswers = { ...(session.missionAnswers ?? {}), [missionId]: validation.data };
      const missionScores = { ...(session.missionScores ?? {}), [missionId]: score };
      const missionsDone = Object.keys(missionScores).length;
      const liveScore = Object.values(missionScores).reduce((a, b) => a + b, 0);

      // itemStats only ever reflects the player's RANKED run this round —
      // the first session they start (test mode has no other session to
      // worry about, since replay is blocked there; practice mode allows
      // replays, but a later replay session must not pollute the stats a
      // teacher reviews). statsSessionId is reset to null by
      // admin.reopenLobby for every new round.
      const isRankedSession = !player?.statsSessionId || player.statsSessionId === sessionId;
      const shouldRecordStats = isRankedSession && !alreadyRecordedThisMission;

      const hits = shouldRecordStats ? computeItemHits(missionId as MissionId, run, validation.data) : [];
      const refs = hits.map((h) => itemStatsCol.doc(h.itemId));
      const snaps = await Promise.all(refs.map((ref) => tx.get(ref)));

      tx.update(sessionRef, { missionAnswers, missionScores });

      const playerUpdate: Record<string, unknown> = { missionsDone, liveScore, lastSeen: Date.now() };
      if (!player?.statsSessionId) playerUpdate.statsSessionId = sessionId;
      tx.set(playerRef, playerUpdate, { merge: true });

      hits.forEach((hit, i) => {
        const prev = snaps[i].data() as
          | { shown?: number; correct?: number; optionCounts?: Record<string, number> }
          | undefined;
        tx.set(
          refs[i],
          {
            shown: (prev?.shown ?? 0) + 1,
            correct: (prev?.correct ?? 0) + (hit.correct ? 1 : 0),
            optionCounts: { ...(prev?.optionCounts ?? {}), [hit.chosenOptionId]: (prev?.optionCounts?.[hit.chosenOptionId] ?? 0) + 1 },
            reportRef: hit.reportRef,
            dim: hit.dim,
          },
          { merge: true }
        );
      });

      return { score, missionsDone, liveScore };
    });

    return res.status(200).json({ missionScore: result.score, missionsDone: result.missionsDone, liveScore: result.liveScore });
  } catch (err) {
    if (err instanceof HandledError) return res.status(err.status).json({ error: err.message });
    throw err;
  }
}
