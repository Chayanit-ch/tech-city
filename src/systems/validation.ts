const NICKNAME_PATTERN = /^[฀-๿a-zA-Z0-9 _.-]{2,16}$/;

// Intentionally short — this is a light classroom-appropriate filter, not a
// complete profanity list. Extend if needed for your own class.
const BLOCKED_SUBSTRINGS = ["เหี้ย", "สัส", "ควย", "fuck", "shit", "bitch", "ass"];

export interface NicknameCheck {
  ok: boolean;
  reason?: string;
  clean: string;
}

export function validateNickname(raw: string): NicknameCheck {
  const clean = raw.trim();
  if (clean.length < 2) return { ok: false, reason: "ชื่อเล่นสั้นเกินไป", clean };
  if (clean.length > 16) return { ok: false, reason: "ชื่อเล่นยาวเกินไป (ไม่เกิน 16 ตัวอักษร)", clean };
  if (!NICKNAME_PATTERN.test(clean)) {
    return { ok: false, reason: "ใช้ได้เฉพาะตัวอักษรไทย/อังกฤษ ตัวเลข และเว้นวรรค", clean };
  }
  const lower = clean.toLowerCase();
  if (BLOCKED_SUBSTRINGS.some((bad) => lower.includes(bad))) {
    return { ok: false, reason: "กรุณาใช้ชื่อเล่นที่สุภาพ", clean };
  }
  return { ok: true, clean };
}

export function nicknameKey(nickname: string): string {
  const key = nickname.trim().toLowerCase().replace(/[/\\]/g, "_").slice(0, 120);
  return key || "player";
}

const ROOM_CODE_PATTERN = /^[A-Z0-9]{4,8}$/;

export function validateRoomCode(raw: string): boolean {
  return ROOM_CODE_PATTERN.test(raw.trim().toUpperCase());
}

export function normalizeRoomCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}
