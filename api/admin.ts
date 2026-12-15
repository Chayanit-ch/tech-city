import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getAdminDb, isServerFirebaseConfigured } from "./_lib/firebaseAdmin.js";
import { generateRoomCode, normalizeRoomCode, validateRoomCode } from "../src/systems/validation.js";

type Action = "verifyPin" | "createRoom" | "openRoom" | "closeRoom" | "resetRoom";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });
  if (!isServerFirebaseConfigured) return res.status(503).json({ error: "cloud leaderboard not configured" });

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body ?? {};
  const { pin, action, roomCode } = body as { pin?: string; action?: Action; roomCode?: string };

  const adminPin = process.env.ADMIN_PIN;
  if (!adminPin || pin !== adminPin) {
    return res.status(401).json({ error: "PIN ไม่ถูกต้อง" });
  }

  if (action === "verifyPin") {
    return res.status(200).json({ ok: true });
  }

  const db = getAdminDb()!;

  if (action === "createRoom") {
    const code =
      typeof roomCode === "string" && validateRoomCode(roomCode) ? normalizeRoomCode(roomCode) : generateRoomCode();
    await db
      .collection("rooms")
      .doc(code)
      .set({ name: code, status: "open", createdAt: Date.now() }, { merge: true });
    return res.status(200).json({ roomCode: code });
  }

  if (action === "openRoom" || action === "closeRoom") {
    if (typeof roomCode !== "string" || !validateRoomCode(roomCode)) {
      return res.status(400).json({ error: "รหัสห้องไม่ถูกต้อง" });
    }
    const code = normalizeRoomCode(roomCode);
    await db
      .collection("rooms")
      .doc(code)
      .set({ status: action === "openRoom" ? "open" : "closed" }, { merge: true });
    return res.status(200).json({ ok: true });
  }

  if (action === "resetRoom") {
    if (typeof roomCode !== "string" || !validateRoomCode(roomCode)) {
      return res.status(400).json({ error: "รหัสห้องไม่ถูกต้อง" });
    }
    const code = normalizeRoomCode(roomCode);
    const scoresSnap = await db.collection("rooms").doc(code).collection("scores").get();
    const batch = db.batch();
    scoresSnap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    return res.status(200).json({ ok: true, deleted: scoresSnap.size });
  }

  return res.status(400).json({ error: "unknown action" });
}
