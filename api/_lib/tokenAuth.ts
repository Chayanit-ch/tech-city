import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import type { Firestore } from "firebase-admin/firestore";

/** Opaque bearer token handed to the client; only its hash is ever persisted. */
export function generatePlayerToken(): string {
  return randomBytes(24).toString("base64url");
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function storePlayerToken(db: Firestore, roomCode: string, playerId: string, token: string) {
  await db
    .collection("rooms")
    .doc(roomCode)
    .collection("playerAuth")
    .doc(playerId)
    .set({ tokenHash: hashToken(token) });
}

/** Returns true only if `token` matches the hash stored for this player. */
export async function verifyPlayerToken(
  db: Firestore,
  roomCode: string,
  playerId: string,
  token: string
): Promise<boolean> {
  if (!token) return false;
  const snap = await db.collection("rooms").doc(roomCode).collection("playerAuth").doc(playerId).get();
  if (!snap.exists) return false;
  const stored = (snap.data() as { tokenHash?: string }).tokenHash;
  if (!stored) return false;
  const a = Buffer.from(hashToken(token), "hex");
  const b = Buffer.from(stored, "hex");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
