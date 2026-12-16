import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getAdminDb, isServerFirebaseConfigured } from "./_lib/firebaseAdmin.js";
import { generateRoomCode, normalizeRoomCode, validateRoomCode } from "../src/systems/validation.js";
import { compareByScore } from "../src/systems/leaderboard.js";
import { MISSION_ORDER } from "../src/types/index.js";
import { pickRun, toRunContentIds } from "../src/systems/pickRun.js";
import { randomSeed } from "../src/systems/rng.js";
import type { Avatar, FinalRankingEntry } from "../src/types/index.js";

type Action =
  | "verifyPin"
  | "createRoom"
  | "startGame"
  | "endGame"
  | "reopenLobby"
  | "setLateJoin"
  | "setTestMode"
  | "setReviewItem"
  | "kickPlayer"
  | "resetRoom"
  | "closeRoom"
  | "listRooms";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });
  if (!isServerFirebaseConfigured) return res.status(503).json({ error: "cloud leaderboard not configured" });

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body ?? {};
  const { pin, action, roomCode, roomName, playerId, allowLateJoin, testMode, itemId } = body as {
    pin?: string;
    action?: Action;
    roomCode?: string;
    roomName?: string;
    playerId?: string;
    allowLateJoin?: boolean;
    testMode?: boolean;
    itemId?: string;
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
          // "โหมดทดสอบ" is the room default — every player gets identical
          // content and only their first completed run is ranked. The host
          // can flip to "โหมดฝึก" (per-player random, replays allowed) any
          // time before startGame via the setTestMode action.
          testMode: typeof testMode === "boolean" ? testMode : true,
          testSeed: null,
          contentIds: null,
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

  if (action === "setTestMode") {
    await roomRef.set({ testMode: Boolean(testMode) }, { merge: true });
    return res.status(200).json({ ok: true });
  }

  if (action === "startGame") {
    const roomSnap = await roomRef.get();
    const isTestMode = (roomSnap.data() as { testMode?: boolean } | undefined)?.testMode !== false;
    const playersSnap = await roomRef.collection("players").get();
    const batch = db.batch();
    playersSnap.docs.forEach((d) => batch.update(d.ref, { state: "playing" }));

    if (isTestMode) {
      // One seed for the whole room — every player's /api/start resolves
      // the exact same pickRun() output. contentIds is the same content,
      // stored for host visibility/verification without re-deriving it.
      const testSeed = randomSeed();
      const contentIds = toRunContentIds(pickRun(testSeed));
      batch.set(roomRef, { status: "playing", startedAt: Date.now(), testSeed, contentIds }, { merge: true });
    } else {
      batch.set(roomRef, { status: "playing", startedAt: Date.now(), testSeed: null, contentIds: null }, { merge: true });
    }
    await batch.commit();
    return res.status(200).json({ ok: true });
  }

  if (action === "endGame") {
    // Finalize every player in one batch — this is the fix for the empty
    // host leaderboard: a player's own /api/submit can fail or never fire
    // (slow classroom pacing, a dropped connection), and until now nothing
    // ever finalized them, so they stayed state:"playing" / bestScore:0 /
    // runs:0 forever even with a full liveScore. endGame is now the
    // guaranteed safety net regardless of each player's own submit.
    const playersSnap = await roomRef.collection("players").get();
    const now = Date.now();
    const batch = db.batch();
    const finalRanking: FinalRankingEntry[] = [];

    const finalized = playersSnap.docs.map((d) => {
      const data = d.data() as {
        nickname?: string;
        avatar?: Avatar;
        missionsDone?: number;
        liveScore?: number;
        bestScore?: number;
        bestTimeSec?: number;
        runs?: number;
        state?: string;
      };
      const missionsDone = data.missionsDone ?? 0;
      const liveScore = data.liveScore ?? 0;
      const prevBest = data.bestScore ?? 0;
      const didFinishThisRound = missionsDone >= MISSION_ORDER.length;
      // A player who already called /api/submit themselves this round is
      // already state:"finished" with bestScore/runs already updated — the
      // sweep below must leave them alone, or a player who submits just
      // before the host presses "end game" (the common case) gets runs
      // double-counted: once by their own submit, again by this sweep.
      const alreadyFinalizedThisRound = data.state === "finished";
      const finalState: "finished" | "incomplete" = alreadyFinalizedThisRound
        ? "finished"
        : didFinishThisRound
          ? "finished"
          : "incomplete";
      const bestScore = alreadyFinalizedThisRound ? prevBest : didFinishThisRound ? Math.max(prevBest, liveScore) : prevBest;
      // An incomplete run still used up a session, but only a genuinely
      // finished run counts as a completed "run" for averages/CSV.
      const runs = alreadyFinalizedThisRound ? (data.runs ?? 0) : didFinishThisRound ? (data.runs ?? 0) + 1 : (data.runs ?? 0);
      if (!alreadyFinalizedThisRound) {
        batch.update(d.ref, { state: finalState, bestScore, runs, lastSeen: now });
      }
      return {
        id: d.id,
        nickname: data.nickname ?? "",
        avatar: data.avatar,
        state: finalState,
        liveScore,
        bestScore,
        bestTimeSec: data.bestTimeSec ?? 0,
      };
    });

    finalRanking.push(
      ...finalized
        .sort(compareByScore)
        .map((p) => ({
          playerId: p.id,
          nickname: p.nickname,
          avatar: p.avatar as Avatar,
          score: p.state === "finished" ? p.bestScore : p.liveScore,
          timeSec: p.bestTimeSec,
        }))
    );

    batch.set(roomRef, { status: "ended", endedAt: now, finalRanking }, { merge: true });
    await batch.commit();
    return res.status(200).json({ ok: true, finalRanking });
  }

  if (action === "reopenLobby") {
    const [playersSnap, roomSnap] = await Promise.all([roomRef.collection("players").get(), roomRef.get()]);
    const prevRound = (roomSnap.data() as { round?: number } | undefined)?.round ?? 0;
    const batch = db.batch();
    playersSnap.docs.forEach((d) =>
      batch.update(d.ref, { state: "lobby", missionsDone: 0, liveScore: 0, statsSessionId: null })
    );
    batch.set(
      roomRef,
      { status: "lobby", startedAt: null, endedAt: null, finalRanking: [], round: prevRound + 1, testSeed: null, contentIds: null, reviewItemId: null },
      { merge: true }
    );
    await batch.commit();
    return res.status(200).json({ ok: true });
  }

  if (action === "setLateJoin") {
    await roomRef.set({ allowLateJoin: Boolean(allowLateJoin) }, { merge: true });
    return res.status(200).json({ ok: true });
  }

  if (action === "setReviewItem") {
    await roomRef.set({ reviewItemId: typeof itemId === "string" ? itemId : null }, { merge: true });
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
