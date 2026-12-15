import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getAdminDb, isServerFirebaseConfigured } from "./_lib/firebaseAdmin.js";
import { validateNickname, validateRoomCode, normalizeRoomCode } from "../src/systems/validation.js";
import { randomSeed } from "../src/systems/rng.js";
import { pickRun, toRunContentIds } from "../src/systems/pickRun.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });
  if (!isServerFirebaseConfigured) return res.status(503).json({ error: "cloud leaderboard not configured" });

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body ?? {};
  const { roomCode, nickname } = body as { roomCode?: string; nickname?: string };

  if (typeof roomCode !== "string" || !validateRoomCode(roomCode)) {
    return res.status(400).json({ error: "รหัสห้องไม่ถูกต้อง" });
  }
  const nickCheck = validateNickname(String(nickname ?? ""));
  if (!nickCheck.ok) return res.status(400).json({ error: nickCheck.reason });

  const db = getAdminDb()!;
  const code = normalizeRoomCode(roomCode);
  const roomRef = db.collection("rooms").doc(code);
  const roomSnap = await roomRef.get();
  if (!roomSnap.exists) return res.status(404).json({ error: "ไม่พบห้องนี้" });
  const room = roomSnap.data()!;
  if (room.status !== "open") return res.status(403).json({ error: "ห้องนี้ปิดรับผู้เล่นแล้ว" });

  const seed = randomSeed();
  const run = pickRun(seed);
  const contentIds = toRunContentIds(run);

  const sessionRef = roomRef.collection("sessions").doc();
  await sessionRef.set({
    nickname: nickCheck.clean,
    seed,
    contentIds,
    startedAt: Date.now(),
    submitted: false,
  });

  return res.status(200).json({ sessionId: sessionRef.id, seed });
}
