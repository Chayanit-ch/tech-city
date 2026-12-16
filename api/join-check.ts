import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getAdminDb, isServerFirebaseConfigured } from "./_lib/firebaseAdmin.js";
import { validateRoomCode, normalizeRoomCode } from "../src/systems/validation.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });
  if (!isServerFirebaseConfigured) return res.status(503).json({ error: "cloud leaderboard not configured" });

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body ?? {};
  const { roomCode } = body as { roomCode?: string };

  if (typeof roomCode !== "string" || !validateRoomCode(roomCode)) {
    return res.status(200).json({ exists: false });
  }

  const db = getAdminDb()!;
  const code = normalizeRoomCode(roomCode);
  const snap = await db.collection("rooms").doc(code).get();
  if (!snap.exists) return res.status(200).json({ exists: false });

  const room = snap.data() as { name?: string; status?: string; allowLateJoin?: boolean };
  return res.status(200).json({
    exists: true,
    status: room.status ?? "lobby",
    name: room.name ?? code,
    allowLateJoin: Boolean(room.allowLateJoin),
  });
}
