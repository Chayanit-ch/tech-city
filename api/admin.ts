import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getAdminDb, isServerFirebaseConfigured } from "./_lib/firebaseAdmin.js";
import { generateRoomCode, normalizeRoomCode, validateRoomCode } from "../src/systems/validation.js";

type Action =
  | "verifyPin"
  | "createRoom"
  | "startGame"
  | "endGame"
  | "reopenLobby"
  | "setLateJoin"
  | "kickPlayer"
  | "resetRoom"
  | "closeRoom"
  | "listRooms";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });
  if (!isServerFirebaseConfigured) return res.status(503).json({ error: "cloud leaderboard not configured" });

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body ?? {};
  const { pin, action, roomCode, roomName, playerId, allowLateJoin } = body as {
    pin?: string;
    action?: Action;
    roomCode?: string;
    roomName?: string;
    playerId?: string;
    allowLateJoin?: boolean;
  };

  const adminPin = process.env.ADMIN_PIN;
  if (!adminPin || pin !== adminPin) {
    return res.status(401).json({ error: "PIN ไม่ถูกต้อง" });
  }

  if (action === "verifyPin") {
    return res.status(200).json({ ok: true });
  }

  const db = getAdminDb()!;

  if (action === "listRooms") {
    const snap = await db.collection("rooms").orderBy("createdAt", "desc").limit(30).get();
    const rooms = snap.docs.map((d) => ({ code: d.id, ...d.data() }));
    return res.status(200).json({ rooms });
  }

  if (action === "createRoom") {
    const code =
      typeof roomCode === "string" && validateRoomCode(roomCode) ? normalizeRoomCode(roomCode) : generateRoomCode();
    await db
      .collection("rooms")
      .doc(code)
      .set(
        {
          name: typeof roomName === "string" && roomName.trim() ? roomName.trim() : code,
          status: "lobby",
          allowLateJoin: false,
          createdAt: Date.now(),
          startedAt: null,
          endedAt: null,
        },
        { merge: true }
      );
    return res.status(200).json({ roomCode: code });
  }

  if (typeof roomCode !== "string" || !validateRoomCode(roomCode)) {
    return res.status(400).json({ error: "รหัสห้องไม่ถูกต้อง" });
  }
  const code = normalizeRoomCode(roomCode);
  const roomRef = db.collection("rooms").doc(code);

  if (action === "startGame") {
    const playersSnap = await roomRef.collection("players").get();
    const batch = db.batch();
    playersSnap.docs.forEach((d) => batch.update(d.ref, { state: "playing" }));
    batch.set(roomRef, { status: "playing", startedAt: Date.now() }, { merge: true });
    await batch.commit();
    return res.status(200).json({ ok: true });
  }

  if (action === "endGame") {
    await roomRef.set({ status: "ended", endedAt: Date.now() }, { merge: true });
    return res.status(200).json({ ok: true });
  }

  if (action === "reopenLobby") {
    const playersSnap = await roomRef.collection("players").get();
    const batch = db.batch();
    playersSnap.docs.forEach((d) => batch.update(d.ref, { state: "lobby", missionsDone: 0, liveScore: 0 }));
    batch.set(roomRef, { status: "lobby", startedAt: null, endedAt: null }, { merge: true });
    await batch.commit();
    return res.status(200).json({ ok: true });
  }

  if (action === "setLateJoin") {
    await roomRef.set({ allowLateJoin: Boolean(allowLateJoin) }, { merge: true });
    return res.status(200).json({ ok: true });
  }

  if (action === "kickPlayer") {
    if (typeof playerId !== "string" || !playerId) return res.status(400).json({ error: "ไม่พบผู้เล่น" });
    await Promise.all([
      roomRef.collection("players").doc(playerId).delete(),
      roomRef.collection("playerAuth").doc(playerId).delete(),
    ]);
    return res.status(200).json({ ok: true });
  }

  if (action === "closeRoom") {
    await roomRef.set({ status: "closed" }, { merge: true });
    return res.status(200).json({ ok: true });
  }

  if (action === "resetRoom") {
    const [playersSnap, sessionsSnap, authSnap] = await Promise.all([
      roomRef.collection("players").get(),
      roomRef.collection("sessions").get(),
      roomRef.collection("playerAuth").get(),
    ]);
    const batch = db.batch();
    playersSnap.docs.forEach((d) => batch.delete(d.ref));
    sessionsSnap.docs.forEach((d) => batch.delete(d.ref));
    authSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.set(roomRef, { status: "lobby", startedAt: null, endedAt: null }, { merge: true });
    await batch.commit();
    return res.status(200).json({ ok: true, deleted: playersSnap.size });
  }

  return res.status(400).json({ error: "unknown action" });
}
