import { describe, it, expect, vi, beforeEach } from "vitest";
import { pickRun } from "../src/systems/pickRun";
import { FakeDb } from "./_lib/testFirestore";
import { TF_ITEMS, SORT_CARDS, POSNEG_CARDS, ODD_ITEMS } from "../src/data/knowledgeRush";
import type { DetectiveAnswer, FutureAnswer, MissionId, PlannerAnswer, PuzzleAnswer, RushAnswer } from "../src/types";

const fakeDb = new FakeDb();

vi.mock("./_lib/firebaseAdmin.js", () => ({
  isServerFirebaseConfigured: true,
  getAdminDb: () => fakeDb,
}));
vi.mock("./_lib/tokenAuth.js", () => ({
  verifyPlayerToken: async () => true,
}));

const progressHandler = (await import("./progress")).default;
const submitHandler = (await import("./submit")).default;
const startHandler = (await import("./start")).default;

function fakeReqRes(body: unknown) {
  const req = { method: "POST", body } as unknown as Parameters<typeof progressHandler>[0];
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
  } as unknown as Parameters<typeof progressHandler>[1];
  return { req, res, status: () => statusCode, json: () => jsonBody };
}

const ROOM_CODE = "E2E1";
const SEED = 777001;

function bestAnswersFor(seed: number) {
  const run = pickRun(seed);
  const planner: PlannerAnswer = { builtTypes: [...new Set(run.cityBrief.problems.flatMap((p) => p.solvedBy))] };
  const puzzle: PuzzleAnswer = {
    matches: Object.fromEntries(
      run.techPairs.map((p) => [p.techId, { applicationId: p.application.id, attempts: 1, correct: true }])
    ),
  };
  const bestCause = run.crisisCase.causes.find((c) => c.quality === "best")!;
  const bestSolution = run.crisisCase.solutions.find((s) => s.quality === "best")!;
  const redHerring = run.crisisCase.clues.find((c) => !c.relevant)!;
  const detective: DetectiveAnswer = { irrelevantClueId: redHerring.id, causeId: bestCause.id, solutionId: bestSolution.id };
  const bestPlan = run.dilemma.plans.find((p) => p.quality === "best")!;
  const safeguardIds = run.dilemma.safeguards.filter((s) => s.relevant).map((s) => s.id);
  const future: FutureAnswer = { planId: bestPlan.id, safeguardIds };

  const rush: RushAnswer = {
    tf: Object.fromEntries(run.rush.tfIds.map((id) => [id, TF_ITEMS.find((i) => i.id === id)!.answer])),
    sortBins: Object.fromEntries(run.rush.sortCardIds.map((id) => [id, SORT_CARDS.find((c) => c.id === id)!.bin])),
    posnegBins: Object.fromEntries(run.rush.posnegCardIds.map((id) => [id, POSNEG_CARDS.find((c) => c.id === id)!.bin])),
    oddChoice: Object.fromEntries(run.rush.oddIds.map((id) => [id, ODD_ITEMS.find((i) => i.id === id)!.oddIndex])),
  };
  return { planner, puzzle, detective, future, rush };
}

async function seedSession(sessionId: string, playerId: string, seed = SEED) {
  fakeDb.store.set(`rooms/${ROOM_CODE}`, { status: "playing" });
  fakeDb.store.set(`rooms/${ROOM_CODE}/sessions/${sessionId}`, {
    playerId,
    seed,
    submitted: false,
    missionAnswers: {},
    missionScores: {},
  });
  fakeDb.store.set(`rooms/${ROOM_CODE}/players/${playerId}`, {
    state: "playing",
    missionsDone: 0,
    liveScore: 0,
    bestScore: 0,
    bestTimeSec: 0,
    runs: 0,
  });
}

function callProgress(playerId: string, sessionId: string, missionId: MissionId, answer: unknown) {
  const { req, res, status, json } = fakeReqRes({
    roomCode: ROOM_CODE,
    playerId,
    token: "t",
    sessionId,
    missionId,
    answer,
  });
  return progressHandler(req, res).then(() => ({ status: status(), json: json() as any }));
}

function callSubmit(playerId: string, sessionId: string, missionTimeSec = 300) {
  const { req, res, status, json } = fakeReqRes({ roomCode: ROOM_CODE, playerId, token: "t", sessionId, missionTimeSec });
  return submitHandler(req, res).then(() => ({ status: status(), json: json() as any }));
}

beforeEach(() => {
  fakeDb.store.clear();
});

describe("api/progress + api/submit integration (mocked Firestore)", () => {
  it("going through missions 1→4 in order increases liveScore each time, missionsDone reaches 4, and submit total equals the final liveScore", async () => {
    const playerId = "p1";
    const sessionId = "s1";
    await seedSession(sessionId, playerId);
    const answers = bestAnswersFor(SEED);

    let liveScoreSoFar = 0;
    for (const missionId of ["planner", "puzzle", "detective", "future"] as MissionId[]) {
      const { status, json } = await callProgress(playerId, sessionId, missionId, answers[missionId]);
      expect(status).toBe(200);
      expect(json.liveScore).toBeGreaterThan(liveScoreSoFar);
      liveScoreSoFar = json.liveScore;
    }
    expect(liveScoreSoFar).toBeGreaterThan(0);

    const playerDoc = await fakeDb.collection("rooms").doc(ROOM_CODE).collection("players").doc(playerId).get();
    expect((playerDoc.data() as any).missionsDone).toBe(4);
    expect((playerDoc.data() as any).liveScore).toBe(liveScoreSoFar);

    const submitRes = await callSubmit(playerId, sessionId);
    expect(submitRes.status).toBe(200);
    expect(submitRes.json.totalScore).toBe(liveScoreSoFar);
  });

  it("accepts the 4 missions completed out of order and still reaches the same total", async () => {
    const playerId = "p2";
    const sessionId = "s2";
    await seedSession(sessionId, playerId);
    const answers = bestAnswersFor(SEED);

    const order: MissionId[] = ["future", "detective", "planner", "puzzle"];
    let lastResult: { missionsDone: number; liveScore: number } | null = null;
    for (const missionId of order) {
      const { status, json } = await callProgress(playerId, sessionId, missionId, answers[missionId]);
      expect(status).toBe(200);
      lastResult = json;
    }
    expect(lastResult?.missionsDone).toBe(4);

    const submitRes = await callSubmit(playerId, sessionId);
    expect(submitRes.json.totalScore).toBe(lastResult?.liveScore);
  });

  it("a duplicate progress call for the same mission is idempotent (doesn't double-count)", async () => {
    const playerId = "p3";
    const sessionId = "s3";
    await seedSession(sessionId, playerId);
    const answers = bestAnswersFor(SEED);

    const first = await callProgress(playerId, sessionId, "planner", answers.planner);
    const second = await callProgress(playerId, sessionId, "planner", answers.planner);
    expect(first.json.liveScore).toBe(second.json.liveScore);
    expect(second.json.missionsDone).toBe(1);

    const playerDoc = await fakeDb.collection("rooms").doc(ROOM_CODE).collection("players").doc(playerId).get();
    expect((playerDoc.data() as any).liveScore).toBe(first.json.missionScore);
  });

  it("rejects a malformed answer with a 400 naming the bad field, before touching Firestore", async () => {
    const playerId = "p4";
    const sessionId = "s4";
    await seedSession(sessionId, playerId);

    const { status, json } = await callProgress(playerId, sessionId, "detective", { irrelevantClueId: 123, causeId: null, solutionId: null });
    expect(status).toBe(400);
    expect(json.field).toBe("irrelevantClueId");

    const sessionDoc = await fakeDb
      .collection("rooms")
      .doc(ROOM_CODE)
      .collection("sessions")
      .doc(sessionId)
      .get();
    expect((sessionDoc.data() as any).missionScores).toEqual({});
  });

  it("rejects progress on an already-submitted session", async () => {
    const playerId = "p5";
    const sessionId = "s5";
    await seedSession(sessionId, playerId);
    const answers = bestAnswersFor(SEED);
    for (const missionId of ["planner", "puzzle", "detective", "future"] as MissionId[]) {
      await callProgress(playerId, sessionId, missionId, answers[missionId]);
    }
    await callSubmit(playerId, sessionId);

    const { status, json } = await callProgress(playerId, sessionId, "planner", answers.planner);
    expect(status).toBe(409);
    expect(json.error).toBeTruthy();
  });

  it("accepts a submit whose session started before the room ended, even though the room has since ended", async () => {
    const playerId = "p6";
    const sessionId = "s6";
    await seedSession(sessionId, playerId);
    const answers = bestAnswersFor(SEED);
    for (const missionId of ["planner", "puzzle", "detective", "future"] as MissionId[]) {
      await callProgress(playerId, sessionId, missionId, answers[missionId]);
    }

    // The host ends the room while this player's submit hasn't happened yet
    // (e.g. a slow connection) — their session started well before endedAt.
    fakeDb.store.set(`rooms/${ROOM_CODE}`, { status: "ended", endedAt: Date.now() });

    const { status, json } = await callSubmit(playerId, sessionId);
    expect(status).toBe(200);
    expect(json.totalScore).toBeGreaterThan(0);
  });
});

function callStart(roomCode: string, playerId: string) {
  const { req, res, status, json } = fakeReqRes({ roomCode, playerId, token: "t" });
  return startHandler(req, res).then(() => ({ status: status(), json: json() as any }));
}

describe("api/start — test mode", () => {
  const TM_ROOM = "TMOD";

  beforeEach(() => {
    fakeDb.store.set(`rooms/${TM_ROOM}`, { status: "playing", testMode: true, testSeed: 555444 });
  });

  it("every player's /api/start resolves to the room's shared testSeed", async () => {
    const a = await callStart(TM_ROOM, "pA");
    const b = await callStart(TM_ROOM, "pB");
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    expect(a.json.seed).toBe(555444);
    expect(b.json.seed).toBe(555444);
    expect(a.json.seed).toBe(b.json.seed);
  });

  it("rejects a second /api/start for a player who already finished this round", async () => {
    fakeDb.store.set(`rooms/${TM_ROOM}/players/pC`, { state: "finished" });
    const { status, json } = await callStart(TM_ROOM, "pC");
    expect(status).toBe(409);
    expect(json.error).toBe("ส่งคำตอบแล้ว รอประกาศผล");
  });

  it("practice mode (testMode:false) gives each /api/start call its own random seed, not the room's testSeed", async () => {
    fakeDb.store.set(`rooms/${TM_ROOM}`, { status: "playing", testMode: false, testSeed: null });
    const { status, json } = await callStart(TM_ROOM, "pD");
    expect(status).toBe(200);
    expect(json.seed).not.toBe(555444);
  });

  it("practice mode allows a replay even after the player already finished", async () => {
    fakeDb.store.set(`rooms/${TM_ROOM}`, { status: "playing", testMode: false, testSeed: null });
    fakeDb.store.set(`rooms/${TM_ROOM}/players/pE`, { state: "finished" });
    const { status } = await callStart(TM_ROOM, "pE");
    expect(status).toBe(200);
  });
});

describe("api/progress — itemStats", () => {
  it("records shown/correct/optionCounts for every gradable item touched by a mission", async () => {
    const playerId = "is1";
    const sessionId = "is-s1";
    await seedSession(sessionId, playerId);
    const answers = bestAnswersFor(SEED);

    await callProgress(playerId, sessionId, "rush", answers.rush);

    const run = pickRun(SEED);
    for (const id of run.rush.tfIds) {
      const stat = (await fakeDb.collection("rooms").doc(ROOM_CODE).collection("itemStats").doc(id).get()).data() as any;
      expect(stat.shown).toBe(1);
      expect(stat.correct).toBe(1); // bestAnswersFor answers every TF item correctly
      expect(stat.dim).toBeTruthy();
      expect(stat.reportRef).toBeTruthy();
    }
  });

  it("doesn't double-count a retried /api/progress call for the same session + mission", async () => {
    const playerId = "is2";
    const sessionId = "is-s2";
    await seedSession(sessionId, playerId);
    const answers = bestAnswersFor(SEED);

    await callProgress(playerId, sessionId, "rush", answers.rush);
    await callProgress(playerId, sessionId, "rush", answers.rush); // retry of the exact same mission+session

    const run = pickRun(SEED);
    const stat = (await fakeDb.collection("rooms").doc(ROOM_CODE).collection("itemStats").doc(run.rush.tfIds[0]).get()).data() as any;
    expect(stat.shown).toBe(1);
  });

  it("does NOT record stats for a second (replay) session once the player already has a ranked session", async () => {
    const playerId = "is3";
    const firstSession = "is-s3a";
    const secondSession = "is-s3b";
    await seedSession(firstSession, playerId);
    const answers = bestAnswersFor(SEED);
    await callProgress(playerId, firstSession, "rush", answers.rush);

    // A practice-mode replay: a new session for the same player, same room —
    // seed only the session doc, not the player doc (re-seeding the player
    // doc would wipe the statsSessionId this test is exercising, which a
    // real replay via /api/start never does).
    fakeDb.store.set(`rooms/${ROOM_CODE}/sessions/${secondSession}`, {
      playerId,
      seed: SEED,
      submitted: false,
      missionAnswers: {},
      missionScores: {},
    });
    await callProgress(playerId, secondSession, "rush", answers.rush);

    const run = pickRun(SEED);
    const stat = (await fakeDb.collection("rooms").doc(ROOM_CODE).collection("itemStats").doc(run.rush.tfIds[0]).get()).data() as any;
    // Only the first (ranked) session's answer counted — not doubled by the replay.
    expect(stat.shown).toBe(1);
  });
});
