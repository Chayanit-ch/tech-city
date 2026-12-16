import { describe, it, expect, vi, beforeEach } from "vitest";
import { FakeDb } from "./_lib/testFirestore";

const fakeDb = new FakeDb();
const PIN = "1234";

vi.mock("./_lib/firebaseAdmin.js", () => ({
  isServerFirebaseConfigured: true,
  getAdminDb: () => fakeDb,
}));

process.env.ADMIN_PIN = PIN;
const adminHandler = (await import("./admin")).default;

function fakeReqRes(body: unknown) {
  const req = { method: "POST", body } as unknown as Parameters<typeof adminHandler>[0];
  let statusCode = 200;
  let jsonBody: unknown = null;
  const res = {
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(obj: unknown) {
      jsonBody = obj;
      return res;
    },
  } as unknown as Parameters<typeof adminHandler>[1];
  return { req, res, status: () => statusCode, json: () => jsonBody };
}

function call(body: Record<string, unknown>) {
  const { req, res, status, json } = fakeReqRes({ pin: PIN, ...body });
  return adminHandler(req, res).then(() => ({ status: status(), json: json() as any }));
}

const ROOM = "ETST";

function seedPlayer(id: string, overrides: Record<string, unknown> = {}) {
  fakeDb.store.set(`rooms/${ROOM}/players/${id}`, {
    nickname: id,
    avatar: { skinTone: "light", shirtColor: "#000", hairStyle: "short", hairColor: "#000", accessory: "none" },
    state: "playing",
    missionsDone: 0,
    liveScore: 0,
    bestScore: 0,
    bestTimeSec: 0,
    runs: 0,
    ...overrides,
  });
}

beforeEach(() => {
  fakeDb.store.clear();
  fakeDb.store.set(`rooms/${ROOM}`, { status: "playing", allowLateJoin: false });
});

describe("admin.endGame finalization", () => {
  it("finishes players who reached missionsDone 5 and marks the rest incomplete", async () => {
    seedPlayer("finished-higher", { missionsDone: 5, liveScore: 300, bestScore: 250, runs: 1 });
    seedPlayer("finished-lower-live", { missionsDone: 5, liveScore: 180, bestScore: 220, runs: 2 });
    seedPlayer("midway", { missionsDone: 2, liveScore: 90 });
    seedPlayer("untouched", { missionsDone: 0, liveScore: 0 });

    const { status, json } = await call({ action: "endGame", roomCode: ROOM });
    expect(status).toBe(200);

    const get = (id: string) => (fakeDb.store.get(`rooms/${ROOM}/players/${id}`) as any) ?? {};

    // bestScore = max(prevBest, liveScore) only for players who actually finished.
    expect(get("finished-higher").state).toBe("finished");
    expect(get("finished-higher").bestScore).toBe(300); // liveScore beat prior best
    expect(get("finished-higher").runs).toBe(2);

    expect(get("finished-lower-live").state).toBe("finished");
    expect(get("finished-lower-live").bestScore).toBe(220); // prior best beat this round's liveScore
    expect(get("finished-lower-live").runs).toBe(3);

    expect(get("midway").state).toBe("incomplete");
    expect(get("midway").bestScore).toBe(0); // never bumped — liveScore is what represents them, not bestScore
    expect(get("midway").runs).toBe(0); // an incomplete attempt doesn't count as a finished run

    expect(get("untouched").state).toBe("incomplete");

    const room = fakeDb.store.get(`rooms/${ROOM}`) as any;
    expect(room.status).toBe("ended");
    expect(typeof room.endedAt).toBe("number");
    expect(json.finalRanking).toBeDefined();
  });

  it("doesn't double-count runs for a player who already submitted themselves this round", async () => {
    // The common case: the player's own /api/submit already fired (state
    // is already "finished", runs already bumped) before the host pressed
    // "end game" — the sweep must leave them exactly as submit left them.
    seedPlayer("self-submitted", { state: "finished", missionsDone: 5, liveScore: 400, bestScore: 400, runs: 1 });

    const { json } = await call({ action: "endGame", roomCode: ROOM });

    const player = fakeDb.store.get(`rooms/${ROOM}/players/self-submitted`) as any;
    expect(player.state).toBe("finished");
    expect(player.bestScore).toBe(400);
    expect(player.runs).toBe(1); // NOT 2 — already counted by their own submit

    expect(json.finalRanking.find((p: any) => p.playerId === "self-submitted").score).toBe(400);
  });

  it("writes finalRanking in displayScore order with a time tiebreak, using liveScore for incomplete players", async () => {
    seedPlayer("a", { missionsDone: 5, liveScore: 400, bestScore: 0, bestTimeSec: 200 });
    seedPlayer("b", { missionsDone: 5, liveScore: 400, bestScore: 0, bestTimeSec: 150 }); // tie on score, faster time wins
    seedPlayer("c", { missionsDone: 1, liveScore: 500 }); // incomplete but a high liveScore still ranks by it

    const { json } = await call({ action: "endGame", roomCode: ROOM });
    const order = json.finalRanking.map((p: any) => p.playerId);

    // c's liveScore (500) beats a/b's finished bestScore (400), and b (faster time) ranks above a.
    expect(order).toEqual(["c", "b", "a"]);
    expect(json.finalRanking.find((p: any) => p.playerId === "c").score).toBe(500);
  });

  it("reopenLobby resets missionsDone/liveScore, bumps round, and clears finalRanking", async () => {
    seedPlayer("p1", { missionsDone: 5, liveScore: 300, bestScore: 300, state: "finished" });
    fakeDb.store.set(`rooms/${ROOM}`, { status: "ended", endedAt: Date.now(), finalRanking: [{ playerId: "p1" }], round: 2 });

    const { status } = await call({ action: "reopenLobby", roomCode: ROOM });
    expect(status).toBe(200);

    const room = fakeDb.store.get(`rooms/${ROOM}`) as any;
    expect(room.status).toBe("lobby");
    expect(room.round).toBe(3);
    expect(room.finalRanking).toEqual([]);

    const player = fakeDb.store.get(`rooms/${ROOM}/players/p1`) as any;
    expect(player.state).toBe("lobby");
    expect(player.missionsDone).toBe(0);
    expect(player.liveScore).toBe(0);
    // bestScore/runs survive into the new round so the leaderboard still remembers past performance.
    expect(player.bestScore).toBe(300);
  });
});

describe("admin.startGame test mode", () => {
  it("defaults to test mode (room.testMode unset) and generates a shared testSeed + contentIds", async () => {
    seedPlayer("p1");
    const { status } = await call({ action: "startGame", roomCode: ROOM });
    expect(status).toBe(200);
    const room = fakeDb.store.get(`rooms/${ROOM}`) as any;
    expect(room.status).toBe("playing");
    expect(typeof room.testSeed).toBe("number");
    expect(room.contentIds).toBeDefined();
    expect(room.contentIds.rush.tfIds).toHaveLength(4);
  });

  it("does not write a testSeed when the room was switched to practice mode", async () => {
    seedPlayer("p1");
    fakeDb.store.set(`rooms/${ROOM}`, { status: "lobby", allowLateJoin: false, testMode: false });
    const { status } = await call({ action: "startGame", roomCode: ROOM });
    expect(status).toBe(200);
    const room = fakeDb.store.get(`rooms/${ROOM}`) as any;
    expect(room.testSeed).toBeNull();
    expect(room.contentIds).toBeNull();
  });

  it("setTestMode flips room.testMode", async () => {
    const { status } = await call({ action: "setTestMode", roomCode: ROOM, testMode: false });
    expect(status).toBe(200);
    expect((fakeDb.store.get(`rooms/${ROOM}`) as any).testMode).toBe(false);
  });
});
