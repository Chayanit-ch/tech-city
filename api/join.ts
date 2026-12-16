import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getAdminDb, isServerFirebaseConfigured } from "./_lib/firebaseAdmin.js";
import { generatePlayerToken, storePlayerToken } from "./_lib/tokenAuth.js";
import { validateNickname, validateRoomCode, normalizeRoomCode, nicknameKey } from "../src/systems/validation.js";
import { DEFAULT_AVATAR, SKIN_TONES, SHIRT_COLORS, HAIR_STYLES, HAIR_COLORS, ACCESSORIES } from "../src/data/avatarPresets.js";
import type { Avatar } from "../src/types/index.js";

function sanitizeAvatar(raw: unknown): Avatar {
  const a = (raw ?? {}) as Partial<Avatar>;
  return {
    skinTone: SKIN_TONES.some((t) => t.id === a.skinTone) ? a.skinTone! : DEFAULT_AVATAR.skinTone,
    shirtColor: typeof a.shirtColor === "string" && SHIRT_COLORS.includes(a.shirtColor) ? a.shirtColor : DEFAULT_AVATAR.shirtColor,
    hairStyle: HAIR_STYLES.some((h) => h.id === a.hairStyle) ? a.hairStyle! : DEFAULT_AVATAR.hairStyle,
    hairColor: typeof a.hairColor === "string" && HAIR_COLORS.includes(a.hairColor) ? a.hairColor : DEFAULT_AVATAR.hairColor,
    accessory: ACCESSORIES.some((x) => x.id === a.accessory) ? a.accessory! : DEFAULT_AVATAR.accessory,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });
  if (!isServerFirebaseConfigured) return res.status(503).json({ error: "cloud leaderboard not configured" });

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body ?? {};
  const { roomCode, nickname, avatar } = body as { roomCode?: string; nickname?: string; avatar?: unknown };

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
  const room = roomSnap.data() as { status?: string; allowLateJoin?: boolean };
  const status = room.status ?? "lobby";
  if (status === "closed") return res.status(403).json({ error: "ห้องปิดแล้ว" });
  if (status === "ended") return res.status(403).json({ error: "เกมจบแล้ว" });
  if (status === "playing" && !room.allowLateJoin) {
    return res.status(403).json({ error: "เกมเริ่มไปแล้ว" });
  }

  const playersRef = roomRef.collection("players");
  let key = nicknameKey(nickCheck.clean);
  let finalNickname = nickCheck.clean;
  const existing = await playersRef.where("nicknameKey", "==", key).limit(1).get();
  if (!existing.empty) {
    const suffix = Math.floor(10 + Math.random() * 90);
    finalNickname = `${nickCheck.clean}${suffix}`;
    key = nicknameKey(finalNickname);
  }

  const playerRef = playersRef.doc();
  const now = Date.now();
  await playerRef.set({
    nickname: finalNickname,
    nicknameKey: key,
    avatar: sanitizeAvatar(avatar),
    state: status === "playing" ? "playing" : "lobby",
    missionsDone: 0,
    liveScore: 0,
    bestScore: 0,
    bestTimeSec: 0,
    runs: 0,
    joinedAt: now,
    lastSeen: now,
  });

  const token = generatePlayerToken();
  await storePlayerToken(db, code, playerRef.id, token);

  return res.status(200).json({ playerId: playerRef.id, playerToken: token, nickname: finalNickname });
}
