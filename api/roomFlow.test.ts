import { describe, it, expect, vi, beforeEach } from "vitest";
import { pickRun } from "../src/systems/pickRun";
import type { DetectiveAnswer, FutureAnswer, MissionId, PlannerAnswer, PuzzleAnswer } from "../src/types";

// --- In-memory Firestore stand-in, just enough surface for api/progress.ts
//     and api/submit.ts: collection/doc/get/set/update + a transaction that
//     applies its reads/writes against the same in-memory map. ---

class FakeDoc {
  store: Map<string, Record<string, unknown>>;
  path: string;
  constructor(store: Map<string, Record<string, unknown>>, path: string) {
    this.store = store;
    this.path = path;
  }
  get id() {
    return this.path.split("/").pop()!;
  }
  async get() {
    const data = this.store.get(this.path);
    return { exists: data !== undefined, data: () => data, id: this.id };
  }
  async set(data: Record<string, unknown>, opts?: { merge?: boolean }) {
    const prev = opts?.merge ? (this.store.get(this.path) ?? {}) : {};
    this.store.set(this.path, { ...prev, ...data });
  }
  async update(data: Record<string, unknown>) {
    const prev = this.store.get(this.path) ?? {};
    this.store.set(this.path, { ...prev, ...data });
  }
  collection(name: string) {
    return new FakeCollection(this.store, `${this.path}/${name}`);
  }
}

class FakeCollection {
  store: Map<string, Record<string, unknown>>;
  path: string;
  constructor(store: Map<string, Record<string, unknown>>, path: string) {
    this.store = store;
    this.path = path;
  }
  doc(id?: string) {
    return new FakeDoc(this.store, `${this.path}/${id ?? Math.random().toString(36).slice(2, 8)}`);
  }
  async get() {
    const prefix = this.path + "/";
    const docs = [...this.store.entries()]
      .filter(([p]) => p.startsWith(prefix) && !p.slice(prefix.length).includes("/"))
      .map(([p, data]) => ({ id: p.slice(prefix.length), data: () => data, exists: true }));
    return { docs, size: docs.length };
  }
}

class FakeDb {
  store = new Map<string, Record<string, unknown>>();
  collection(name: string) {
    return new FakeCollection(this.store, name);
  }
  async runTransaction<T>(fn: (tx: FakeTx) => Promise<T>): Promise<T> {
    return fn({
      get: (ref: FakeDoc) => ref.get(),
      update: (ref: FakeDoc, data: Record<string, unknown>) => void ref.update(data),
      set: (ref: FakeDoc, data: Record<string, unknown>, opts?: { merge?: boolean }) => void ref.set(data, opts),
    });
  }
}
interface FakeTx {
  get: (ref: FakeDoc) => ReturnType<FakeDoc["get"]>;
  update: (ref: FakeDoc, data: Record<string, unknown>) => void;
  set: (ref: FakeDoc, data: Record<string, unknown>, opts?: { merge?: boolean }) => void;
}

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
  return { planner, puzzle, detective, future };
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
});
