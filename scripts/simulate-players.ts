/**
 * Simulates a classroom's worth of players hitting the real room API
 * (join -> start -> progress x4 -> submit), so you can test the /screen
 * projector view and the /host dashboard before class without 30 actual
 * phones.
 *
 * Usage:
 *   npx tsx scripts/simulate-players.ts --url=https://your-site.vercel.app --room=TC7K --count=30
 *
 * By default the script joins all bots into the lobby, then waits for you to
 * press "เริ่มเกม" on /host yourself (so you can watch the avatar wall fill
 * in on /screen first). Pass --pin=<ADMIN_PIN> to also auto-start the room
 * once everyone has joined, for a fully unattended run.
 *
 * Pass --end-after=<seconds> (requires --pin) to have the script call
 * admin.endGame that many seconds after the room starts — players then all
 * play CONCURRENTLY (not one at a time) so some are realistically still
 * mid-mission when the game ends, exercising admin.endGame's "incomplete"
 * finalization path instead of everyone always finishing cleanly first.
 *
 * Pass --concurrent to have every bot play all 5 missions at once (no
 * --end-after needed) — a load-test dry run for "can N players go through
 * the whole room at the same moment", reporting wall-clock time and
 * success/failure counts at the end. Use a real classroom-sized --count
 * (e.g. 60) against a test-mode room before a live session to check
 * Firestore contention on the shared itemStats docs ahead of time.
 *
 * Requires a room that already exists (create one first via /host).
 */
import { pickRun } from "../src/systems/pickRun";
import { randomAvatar } from "../src/data/avatarPresets";
import { TF_ITEMS, SORT_CARDS, POSNEG_CARDS, ODD_ITEMS } from "../src/data/knowledgeRush";
import { MISSION_ORDER } from "../src/types";
import type { BuildingType, DetectiveAnswer, FutureAnswer, MissionId, PlannerAnswer, PuzzleAnswer, RunContent, RushAnswer } from "../src/types";

interface Args {
  url: string;
  room: string;
  count: number;
  pin?: string;
  endAfterSec?: number;
  concurrent?: boolean;
}

function parseArgs(): Args {
  const args = Object.fromEntries(
    process.argv.slice(2).map((a) => {
      const [k, v] = a.replace(/^--/, "").split("=");
      return [k, v ?? "true"];
    })
  );
  const url = args.url ?? "http://localhost:5173";
  const room = args.room;
  const count = Number(args.count ?? 30);
  if (!room) {
    console.error("Missing --room=XXXX (create a room first via /host)");
    process.exit(1);
  }
  const endAfterSec = args["end-after"] !== undefined ? Number(args["end-after"]) : undefined;
  if (endAfterSec !== undefined && !args.pin) {
    console.error("--end-after requires --pin=<ADMIN_PIN> (admin.endGame needs the PIN)");
    process.exit(1);
  }
  const concurrent = args.concurrent === "true";
  return { url: url.replace(/\/$/, ""), room, count, pin: args.pin, endAfterSec, concurrent };
}

const SKILL_TIERS = ["ace", "average", "weak"] as const;
type SkillTier = (typeof SKILL_TIERS)[number];

function pickTier(): SkillTier {
  const r = Math.random();
  if (r < 0.25) return "ace";
  if (r < 0.75) return "average";
  return "weak";
}

function simulatePlanner(run: RunContent, tier: SkillTier): PlannerAnswer {
  const problemCount = tier === "ace" ? 3 : tier === "average" ? 2 : 1;
  const chosenTypes = new Set<BuildingType>();
  for (const problem of run.cityBrief.problems.slice(0, problemCount)) {
    chosenTypes.add(problem.solvedBy[0]);
  }
  return { builtTypes: Array.from(chosenTypes) };
}

function simulatePuzzle(run: RunContent, tier: SkillTier): PuzzleAnswer {
  const correctCount = tier === "ace" ? 5 : tier === "average" ? 3 : 1;
  const matches: PuzzleAnswer["matches"] = {};
  run.techPairs.forEach((pair, i) => {
    if (i < correctCount) {
      matches[pair.techId] = { applicationId: pair.application.id, attempts: 1, correct: true };
    } else {
      matches[pair.techId] = { applicationId: "wrong", attempts: 2, correct: false };
    }
  });
  return { matches };
}

function simulateDetective(run: RunContent, tier: SkillTier): DetectiveAnswer {
  const redHerring = run.crisisCase.clues.find((c) => !c.relevant)!;
  const solutions = run.crisisCase.solutions;
  const quality = tier === "ace" ? "best" : tier === "average" ? "partial" : "harmful";
  const solution = solutions.find((s) => s.quality === quality) ?? solutions[0];
  const causes = run.crisisCase.causes;
  const cause = tier === "ace" ? causes.find((c) => c.quality === "best")! : causes[Math.floor(Math.random() * causes.length)];
  return {
    irrelevantClueId: tier !== "weak" ? redHerring.id : null,
    causeId: cause.id,
    solutionId: solution.id,
  };
}

function simulateFuture(run: RunContent, tier: SkillTier): FutureAnswer {
  const quality = tier === "ace" ? "best" : tier === "average" ? "partial" : "harmful";
  const plan = run.dilemma.plans.find((p) => p.quality === quality) ?? run.dilemma.plans[0];
  const relevantCount = tier === "ace" ? 2 : tier === "average" ? 1 : 0;
  const safeguardIds = run.dilemma.safeguards
    .filter((s) => s.relevant)
    .slice(0, relevantCount)
    .map((s) => s.id);
  return { planId: plan.id, safeguardIds };
}

function simulateRush(run: RunContent, tier: SkillTier): RushAnswer {
  const correctRate = tier === "ace" ? 1 : tier === "average" ? 0.6 : 0.2;
  const coin = () => Math.random() < correctRate;

  const tf: RushAnswer["tf"] = {};
  for (const id of run.rush.tfIds) {
    const item = TF_ITEMS.find((i) => i.id === id)!;
    tf[id] = coin() ? item.answer : !item.answer;
  }
  const sortBins: RushAnswer["sortBins"] = {};
  for (const id of run.rush.sortCardIds) {
    const card = SORT_CARDS.find((c) => c.id === id)!;
    sortBins[id] = coin() ? card.bin : "career";
  }
  const posnegBins: RushAnswer["posnegBins"] = {};
  for (const id of run.rush.posnegCardIds) {
    const card = POSNEG_CARDS.find((c) => c.id === id)!;
    posnegBins[id] = coin() ? card.bin : "pos";
  }
  const oddChoice: RushAnswer["oddChoice"] = {};
  for (const id of run.rush.oddIds) {
    const item = ODD_ITEMS.find((i) => i.id === id)!;
    oddChoice[id] = coin() ? item.oddIndex : (item.oddIndex + 1) % item.options.length;
  }
  return { tf, sortBins, posnegBins, oddChoice };
}

async function postJson<T>(baseUrl: string, path: string, body: unknown): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) return { ok: false, error: data.error ?? `${res.status}` };
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

async function joinOnePlayer(baseUrl: string, roomCode: string, index: number) {
  const nickname = `Bot${String(index + 1).padStart(2, "0")}`;
  const res = await postJson<{ playerId: string; playerToken: string; nickname: string }>(baseUrl, "/api/join", {
    roomCode,
    nickname,
    avatar: randomAvatar(),
  });
  if (!res.ok) {
    console.warn(`[${nickname}] join failed: ${res.error}`);
    return null;
  }
  console.log(`[${res.data.nickname}] joined lobby (id=${res.data.playerId})`);
  return { nickname: res.data.nickname, playerId: res.data.playerId, token: res.data.playerToken, tier: pickTier() };
}

async function playOnePlayer(baseUrl: string, roomCode: string, player: { nickname: string; playerId: string; token: string; tier: SkillTier }) {
  const { nickname, playerId, token, tier } = player;
  const t0 = Date.now();
  let progressFailures = 0;

  const startRes = await postJson<{ sessionId: string; seed: number }>(baseUrl, "/api/start", { roomCode, playerId, token });
  if (!startRes.ok) {
    console.warn(`[${nickname}] start failed: ${startRes.error}`);
    return { ok: false as const, ms: Date.now() - t0 };
  }
  const { sessionId, seed } = startRes.data;
  console.log(`[${nickname}] /api/start seed=${seed}`);
  const run = pickRun(seed);

  const missionAnswers: Record<MissionId, unknown> = {
    planner: simulatePlanner(run, tier),
    puzzle: simulatePuzzle(run, tier),
    detective: simulateDetective(run, tier),
    future: simulateFuture(run, tier),
    rush: simulateRush(run, tier),
  };

  // Report missions one at a time with a short pause between, so the
  // projector's live per-mission progress dots visibly fill in over time
  // instead of jumping straight to "done" — mirrors a real playthrough.
  for (const missionId of MISSION_ORDER) {
    await new Promise((r) => setTimeout(r, 400 + Math.random() * 600));
    const progRes = await postJson(baseUrl, "/api/progress", {
      roomCode,
      playerId,
      token,
      sessionId,
      missionId,
      answer: missionAnswers[missionId],
    });
    if (!progRes.ok) {
      progressFailures++;
      console.warn(`[${nickname}] progress(${missionId}) failed: ${progRes.error}`);
    }
  }

  const missionTimeSec = Math.round(90 + Math.random() * 150);
  // pretend to spend a bit more wall-clock time, so the server's plausibility check passes
  await new Promise((r) => setTimeout(r, 1200 + Math.random() * 800));

  const submitRes = await postJson<{ totalScore: number; rank: number | null }>(baseUrl, "/api/submit", {
    roomCode,
    playerId,
    token,
    sessionId,
    missionTimeSec,
  });
  if (!submitRes.ok) {
    console.warn(`[${nickname}] submit failed: ${submitRes.error}`);
    return { ok: false as const, seed, progressFailures, ms: Date.now() - t0 };
  }
  console.log(`[${nickname}] (${tier}) score=${submitRes.data.totalScore} rank=${submitRes.data.rank}`);
  return { ok: progressFailures === 0, seed, progressFailures, ms: Date.now() - t0 };
}

async function waitForRoomPlaying(baseUrl: string, roomCode: string) {
  console.log(`Waiting for the room to start — press "เริ่มเกม" on /host (polling /api/join-check)...`);
  for (;;) {
    const res = await postJson<{ exists: boolean; status?: string }>(baseUrl, "/api/join-check", { roomCode });
    if (res.ok && res.data.status === "playing") return;
    if (res.ok && (res.data.status === "closed" || res.data.status === "ended")) {
      console.error(`Room ${roomCode} is ${res.data.status}, aborting.`);
      process.exit(1);
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
}

async function main() {
  const { url, room, count, pin, endAfterSec, concurrent } = parseArgs();
  console.log(`Simulating ${count} players joining room ${room} against ${url}...`);

  const joined: NonNullable<Awaited<ReturnType<typeof joinOnePlayer>>>[] = [];
  for (let i = 0; i < count; i++) {
    // sequential on purpose: keeps server load gentle and logs readable
    // eslint-disable-next-line no-await-in-loop
    const player = await joinOnePlayer(url, room, i);
    if (player) joined.push(player);
  }
  console.log(`Joined ${joined.length}/${count}. Open /screen?room=${room} to see the lobby avatar wall.`);

  if (pin) {
    const startRes = await postJson(url, "/api/admin", { pin, action: "startGame", roomCode: room });
    if (!startRes.ok) {
      console.error(`Auto-start failed: ${startRes.error}`);
      process.exit(1);
    }
    console.log("Auto-started the room via /api/admin.");
  } else {
    await waitForRoomPlaying(url, room);
  }

  const results: Awaited<ReturnType<typeof playOnePlayer>>[] = [];
  const batchStart = Date.now();
  if (endAfterSec !== undefined && pin) {
    console.log(`Room will be ended via admin.endGame in ${endAfterSec}s — players run concurrently so some are caught mid-mission.`);
    setTimeout(() => {
      void postJson(url, "/api/admin", { pin, action: "endGame", roomCode: room }).then((res) => {
        if (!res.ok) console.error(`endGame failed: ${res.error}`);
        else console.log("admin.endGame called — remaining in-flight requests will race it, same as a real classroom.");
      });
    }, endAfterSec * 1000);

    console.log("Room is playing — simulating missions CONCURRENTLY...");
    results.push(...(await Promise.all(joined.map((player) => playOnePlayer(url, room, player)))));
  } else if (concurrent) {
    console.log(`Room is playing — load test: all ${joined.length} bots playing all 5 missions AT ONCE...`);
    results.push(...(await Promise.all(joined.map((player) => playOnePlayer(url, room, player)))));
  } else {
    console.log("Room is playing — simulating missions...");
    for (const player of joined) {
      // eslint-disable-next-line no-await-in-loop
      results.push(await playOnePlayer(url, room, player));
    }
  }
  const batchMs = Date.now() - batchStart;

  // Test mode verification: every bot's /api/start should have resolved to
  // the SAME seed (set once by admin.startGame), proving they all played
  // identical content — pickRun(seed) is already proven deterministic
  // elsewhere, so same seed ⟹ same contentIds.
  const seeds = results.filter((r): r is { seed: number } & typeof r => "seed" in r).map((r) => r.seed);
  const distinctSeeds = new Set(seeds);
  console.log(
    distinctSeeds.size <= 1
      ? `Test mode check: all ${seeds.length} bots got the same seed (${[...distinctSeeds][0]}) — identical contentIds confirmed.`
      : `Practice mode (or mixed): ${distinctSeeds.size} distinct seeds across ${seeds.length} bots.`
  );

  if (concurrent) {
    const ok = results.filter((r) => r.ok).length;
    const totalProgressFailures = results.reduce((sum, r) => sum + ("progressFailures" in r ? (r.progressFailures ?? 0) : 0), 0);
    const times = results.map((r) => r.ms).sort((a, b) => a - b);
    const p50 = times[Math.floor(times.length * 0.5)];
    const p95 = times[Math.floor(times.length * 0.95)];
    console.log(
      `Load test result: ${ok}/${results.length} bots completed all 5 missions + submit successfully ` +
        `(${totalProgressFailures} individual /api/progress failures across all bots), ` +
        `whole batch took ${(batchMs / 1000).toFixed(1)}s wall-clock, ` +
        `per-bot time p50=${(p50 / 1000).toFixed(1)}s p95=${(p95 / 1000).toFixed(1)}s.`
    );
  }

  console.log("Done. Open /screen?room=" + room + " to see the final leaderboard.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
