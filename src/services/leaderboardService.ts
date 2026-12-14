import type { LeaderboardEntry, LeaderboardMode } from "../types";
import { addLocalScore, getLocalLeaderboard, getLocalRank } from "./storageService";
import { getDb, isFirebaseConfigured } from "./firebase";

export const leaderboardMode: LeaderboardMode = isFirebaseConfigured ? "cloud" : "local";

const COLLECTION = "techcity_leaderboard";

export async function submitScore(
  entry: Omit<LeaderboardEntry, "id" | "createdAt">
): Promise<{ entry: LeaderboardEntry; rank: number | null }> {
  if (leaderboardMode === "cloud") {
    const db = await getDb();
    if (db) {
      try {
        const { collection, addDoc } = await import("firebase/firestore");
        const docRef = await addDoc(collection(db, COLLECTION), {
          ...entry,
          createdAt: Date.now(),
        });
        const full: LeaderboardEntry = { ...entry, id: docRef.id, createdAt: Date.now() };
        return { entry: full, rank: null };
      } catch (err) {
        console.warn("[leaderboard] cloud submit failed, using local fallback", err);
      }
    }
  }
  const saved = addLocalScore(entry);
  const rank = getLocalRank(saved.id);
  return { entry: saved, rank };
}

export function subscribeLeaderboard(
  callback: (entries: LeaderboardEntry[]) => void,
  topN = 10
): () => void {
  if (leaderboardMode === "cloud") {
    let unsub: (() => void) | null = null;
    let cancelled = false;
    getDb().then(async (db) => {
      if (cancelled) return;
      if (!db) {
        callback(getLocalLeaderboard().slice(0, topN));
        return;
      }
      try {
        const { collection, onSnapshot, orderBy, query, limit: fsLimit } = await import("firebase/firestore");
        const q = query(collection(db, COLLECTION), orderBy("score", "desc"), fsLimit(topN));
        unsub = onSnapshot(
          q,
          (snap) => {
            const entries: LeaderboardEntry[] = snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<LeaderboardEntry, "id">),
            }));
            entries.sort((a, b) => b.score - a.score || a.timeSeconds - b.timeSeconds);
            callback(entries);
          },
          (err) => {
            console.warn("[leaderboard] cloud subscription error, using local fallback", err);
            callback(getLocalLeaderboard().slice(0, topN));
          }
        );
      } catch (err) {
        console.warn("[leaderboard] cloud subscribe failed", err);
        callback(getLocalLeaderboard().slice(0, topN));
      }
    });
    return () => {
      cancelled = true;
      unsub?.();
    };
  }
  callback(getLocalLeaderboard().slice(0, topN));
  return () => {};
}
