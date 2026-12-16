import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getAdminDb, isServerFirebaseConfigured } from "./_lib/firebaseAdmin.js";
import { verifyPlayerToken } from "./_lib/tokenAuth.js";
import { validateRoomCode, normalizeRoomCode } from "../src/systems/validation.js";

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

  await db.collection("rooms").doc(code).collection("players").doc(playerId).set({ lastSeen: Date.now() }, { merge: true });
  return res.status(200).json({ ok: true });
}
