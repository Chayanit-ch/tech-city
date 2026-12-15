import { getDb } from "./firebase";

export interface RoomStatus {
  name: string;
  status: "open" | "closed";
}

export function subscribeRoomStatus(roomCode: string, callback: (status: RoomStatus | null) => void): () => void {
  let unsub: (() => void) | null = null;
  let cancelled = false;
  getDb().then(async (db) => {
    if (cancelled || !db) {
      callback(null);
      return;
    }
    const { doc, onSnapshot } = await import("firebase/firestore");
    unsub = onSnapshot(
      doc(db, "rooms", roomCode),
      (snap) => {
        if (!snap.exists()) return callback(null);
        const data = snap.data() as { name?: string; status?: string };
        callback({ name: data.name ?? roomCode, status: data.status === "closed" ? "closed" : "open" });
      },
      () => callback(null)
    );
  });
  return () => {
    cancelled = true;
    unsub?.();
  };
}

export interface RoomStats {
  count: number;
  average: number;
  highest: number;
}

export function subscribeRoomStats(roomCode: string, callback: (stats: RoomStats) => void): () => void {
  let unsub: (() => void) | null = null;
  let cancelled = false;
  getDb().then(async (db) => {
    if (cancelled || !db) {
      callback({ count: 0, average: 0, highest: 0 });
      return;
    }
    const { collection, onSnapshot } = await import("firebase/firestore");
    unsub = onSnapshot(
      collection(db, "rooms", roomCode, "scores"),
      (snap) => {
        const scores = snap.docs.map((d) => Number((d.data() as { totalScore?: number }).totalScore ?? 0));
        const count = scores.length;
        const average = count > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / count) : 0;
        const highest = count > 0 ? Math.max(...scores) : 0;
        callback({ count, average, highest });
      },
      () => callback({ count: 0, average: 0, highest: 0 })
    );
  });
  return () => {
    cancelled = true;
    unsub?.();
  };
}
