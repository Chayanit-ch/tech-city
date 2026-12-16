import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getAdminDb, isServerFirebaseConfigured } from "./_lib/firebaseAdmin.js";
import { verifyPlayerToken } from "./_lib/tokenAuth.js";
import { validateRoomCode, normalizeRoomCode } from "../src/systems/validation.js";
import { randomSeed } from "../src/systems/rng.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });
  if (!isServerFirebaseConfigured) return res.status(503).json({ error: "cloud leaderboard not configured" });

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body ?? {};
  const { roomCode, playerId, token } = body as { roomCode?: string; playerId?: string; token?: string };

  if (typeof roomCode !== "string" || !validateRoomCode(roomCode)) {
    return res.status(400).json({ error: "รหัสห้องไม่ถูกต้อง" });
  }
  if (typeof playerId !== "string" || !playerId) return res.status(400).json({ error: "ไม่พบผู้เล่น" });

  const db = getAdminDb()!;
  const code = normalizeRoomCode(roomCode);
  const ok = await verifyPlayerToken(db, code, playerId, String(token ?? ""));
  if (!ok) return res.status(401).json({ error: "เซสชันไม่ถูกต้อง" });

  const roomRef = db.collection("rooms").doc(code);
  const roomSnap = await roomRef.get();
  if (!roomSnap.exists) return res.status(404).json({ error: "ไม่พบห้องนี้" });
  const room = roomSnap.data() as { status?: string; allowLateJoin?: boolean; testMode?: boolean; testSeed?: number | null };
  if (room.status !== "playing" && !(room.status === "lobby" && room.allowLateJoin)) {
    return res.status(403).json({ error: "ยังไม่ถึงเวลาเริ่มเกม" });
  }

  const playerRef = roomRef.collection("players").doc(playerId);

  // Test mode: the player's own completed run this round is final — "เล่น
  // อีกครั้ง" is disabled, so a second /api/start for an already-finished
  // player must be rejected instead of silently handing them a fresh
  // session (which would let them replay and the client's "ส่งคำตอบแล้ว รอ
  // ประกาศผล" state would never have been shown). state only becomes
  // "finished" during an active round and resets at reopenLobby, so this
  // check doesn't need its own round-number bookkeeping.
  if (room.testMode !== false) {
    const playerSnap = await playerRef.get();
    const playerState = (playerSnap.data() as { state?: string } | undefined)?.state;
    if (playerState === "finished") {
      return res.status(409).json({ error: "ส่งคำตอบแล้ว รอประกาศผล" });
    }
  }

  // Test mode: every player gets the SAME seed (set once by admin.startGame)
  // so pickRun(seed) resolves to identical content for the whole room.
  const seed = room.testMode !== false && typeof room.testSeed === "number" ? room.testSeed : randomSeed();

  const sessionRef = roomRef.collection("sessions").doc();
  await sessionRef.set({
    playerId,
    seed,
    startedAt: Date.now(),
    missionAnswers: {},
    submitted: false,
  });

  await playerRef.set({ state: "playing", missionsDone: 0, liveScore: 0, lastSeen: Date.now() }, { merge: true });

  return res.status(200).json({ sessionId: sessionRef.id, seed });
}
