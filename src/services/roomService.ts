import { getDb } from "./firebase";
import type { Avatar, FinalRankingEntry, ItemStatsRecord, RoomPlayerRecord, RoomStatusId, RunContentIds } from "../types";
import { DEFAULT_AVATAR } from "../data/avatarPresets";
export { displayScore, compareByScore } from "../systems/leaderboard";
import { compareByScore } from "../systems/leaderboard";

export interface RoomStatusInfo {
  name: string;
  code: string;
  status: RoomStatusId;
  allowLateJoin: boolean;
  startedAt: number | null;
  endedAt: number | null;
  finalRanking?: FinalRankingEntry[];
  round: number;
  /** "โหมดทดสอบ" (default, true) vs "โหมดฝึก" (false). */
  testMode?: boolean;
  contentIds?: RunContentIds | null;
  reviewItemId?: string | null;
}

/** `error: true` means the realtime listener itself failed — show a
 *  reconnecting banner, never silently substitute local/empty data. */
export function subscribeRoomStatus(
  roomCode: string,
  callback: (status: RoomStatusInfo | null, error?: boolean) => void
): () => void {
  let unsub: (() => void) | null = null;
  let cancelled = false;
  getDb().then(async (db) => {
    if (cancelled) return;
    if (!db) {
      callback(null, true);
      return;
    }
    const { doc, onSnapshot } = await import("firebase/firestore");
    unsub = onSnapshot(
      doc(db, "rooms", roomCode),
      (snap) => {
        if (!snap.exists()) return callback(null);
        const data = snap.data() as {
          name?: string;
          status?: RoomStatusId;
          allowLateJoin?: boolean;
          startedAt?: number | null;
          endedAt?: number | null;
          finalRanking?: FinalRankingEntry[];
          round?: number;
          testMode?: boolean;
          contentIds?: RunContentIds | null;
          reviewItemId?: string | null;
        };
        callback({
          name: data.name ?? roomCode,
          code: roomCode,
          status: data.status ?? "lobby",
          allowLateJoin: Boolean(data.allowLateJoin),
          startedAt: data.startedAt ?? null,
          endedAt: data.endedAt ?? null,
          finalRanking: data.finalRanking,
          round: data.round ?? 0,
          testMode: data.testMode,
          contentIds: data.contentIds,
          reviewItemId: data.reviewItemId,
        });
      },
      () => callback(null, true)
    );
  });
  return () => {
    cancelled = true;
    unsub?.();
  };
}

function toAvatar(raw: unknown): Avatar {
  const a = (raw ?? {}) as Partial<Avatar>;
  return {
    skinTone: a.skinTone ?? DEFAULT_AVATAR.skinTone,
    shirtColor: a.shirtColor ?? DEFAULT_AVATAR.shirtColor,
    hairStyle: a.hairStyle ?? DEFAULT_AVATAR.hairStyle,
    hairColor: a.hairColor ?? DEFAULT_AVATAR.hairColor,
    accessory: a.accessory ?? DEFAULT_AVATAR.accessory,
  };
}

export function subscribeRoomPlayers(
  roomCode: string,
  callback: (players: RoomPlayerRecord[], error?: boolean) => void
): () => void {
  let unsub: (() => void) | null = null;
  let cancelled = false;
  getDb().then(async (db) => {
    if (cancelled) return;
    if (!db) {
      callback([], true);
      return;
    }
    const { collection, onSnapshot } = await import("firebase/firestore");
    unsub = onSnapshot(
      collection(db, "rooms", roomCode, "players"),
      (snap) => {
        const players: RoomPlayerRecord[] = snap.docs.map((d) => {
          const data = d.data() as Partial<RoomPlayerRecord>;
          return {
            id: d.id,
            nickname: data.nickname ?? "?",
            avatar: toAvatar(data.avatar),
            state: data.state ?? "lobby",
            missionsDone: Number(data.missionsDone ?? 0),
            liveScore: Number(data.liveScore ?? 0),
            bestScore: Number(data.bestScore ?? 0),
            bestTimeSec: Number(data.bestTimeSec ?? 0),
            bestMissionScores: data.bestMissionScores,
            bestDimPct: data.bestDimPct,
            runs: Number(data.runs ?? 0),
            joinedAt: Number(data.joinedAt ?? 0),
            lastSeen: Number(data.lastSeen ?? 0),
          };
        });
        players.sort((a, b) => a.joinedAt - b.joinedAt);
        callback(players);
      },
      () => callback([], true)
    );
  });
  return () => {
    cancelled = true;
    unsub?.();
  };
}

export interface ItemStatsEntry extends ItemStatsRecord {
  itemId: string;
}

/** Per-question stats for the host's "สรุป" tab — one doc per gradable item, written by /api/progress. */
export function subscribeItemStats(
  roomCode: string,
  callback: (stats: ItemStatsEntry[], error?: boolean) => void
): () => void {
  let unsub: (() => void) | null = null;
  let cancelled = false;
  getDb().then(async (db) => {
    if (cancelled) return;
    if (!db) {
      callback([], true);
      return;
    }
    const { collection, onSnapshot } = await import("firebase/firestore");
    unsub = onSnapshot(
      collection(db, "rooms", roomCode, "itemStats"),
      (snap) => {
        const stats: ItemStatsEntry[] = snap.docs.map((d) => {
          const data = d.data() as Partial<ItemStatsRecord>;
          return {
            itemId: d.id,
            shown: Number(data.shown ?? 0),
            correct: Number(data.correct ?? 0),
            optionCounts: data.optionCounts ?? {},
            reportRef: data.reportRef ?? "",
            dim: data.dim ?? "career",
          };
        });
        callback(stats);
      },
      () => callback([], true)
    );
  });
  return () => {
    cancelled = true;
    unsub?.();
  };
}

export const ONLINE_THRESHOLD_MS = 60_000;

export function isPlayerOnline(player: RoomPlayerRecord): boolean {
  return Date.now() - player.lastSeen < ONLINE_THRESHOLD_MS;
}

export function rankedPlayers(players: RoomPlayerRecord[]): RoomPlayerRecord[] {
  return [...players].sort(compareByScore);
}
