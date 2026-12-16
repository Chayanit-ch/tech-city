import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getAdminDb, isServerFirebaseConfigured } from "./_lib/firebaseAdmin.js";
import { verifyPlayerToken } from "./_lib/tokenAuth.js";
import { validateRoomCode, normalizeRoomCode } from "../src/systems/validation.js";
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
  const { roomCode, playerId, token, avatar } = body as {
    roomCode?: string;
    playerId?: string;
    token?: string;
    avatar?: unknown;
  };

  if (typeof roomCode !== "string" || !validateRoomCode(roomCode)) {
    return res.status(400).json({ error: "รหัสห้องไม่ถูกต้อง" });
  }
  if (typeof playerId !== "string" || !playerId) return res.status(400).json({ error: "ไม่พบผู้เล่น" });

  const db = getAdminDb()!;
  const code = normalizeRoomCode(roomCode);
  const ok = await verifyPlayerToken(db, code, playerId, String(token ?? ""));
  if (!ok) return res.status(401).json({ error: "เซสชันไม่ถูกต้อง" });

  await db
    .collection("rooms")
    .doc(code)
    .collection("players")
    .doc(playerId)
    .set({ avatar: sanitizeAvatar(avatar) }, { merge: true });

  return res.status(200).json({ ok: true });
}
