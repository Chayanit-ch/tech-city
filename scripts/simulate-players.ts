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
 * Requires a room that already exists (create one first via /host).
 */
import { pickRun } from "../src/systems/pickRun";
import { randomAvatar } from "../src/data/avatarPresets";
import type { BuildingType, DetectiveAnswer, FutureAnswer, MissionId, PlannerAnswer, PuzzleAnswer, RunContent } from "../src/types";

interface Args {
  url: string;
  room: string;
  count: number;
  pin?: string;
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
  return { url: url.replace(/\/$/, ""), room, count, pin: args.pin };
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

  const startRes = await postJson<{ sessionId: string; seed: number }>(baseUrl, "/api/start", { roomCode, playerId, token });
  if (!startRes.ok) {
    console.warn(`[${nickname}] start failed: ${startRes.error}`);
    return;
  }
  const { sessionId, seed } = startRes.data;
  const run = pickRun(seed);

  const missionAnswers: Record<MissionId, unknown> = {
    planner: simulatePlanner(run, tier),
    puzzle: simulatePuzzle(run, tier),
    detective: simulateDetective(run, tier),
    future: simulateFuture(run, tier),
  };

  // Report missions one at a time with a short pause between, so the
  // projector's live per-mission progress dots visibly fill in over time
  // instead of jumping straight to "done" — mirrors a real playthrough.
  for (const missionId of ["planner", "puzzle", "detective", "future"] as MissionId[]) {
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
    return;
  }
  console.log(`[${nickname}] (${tier}) score=${submitRes.data.totalScore} rank=${submitRes.data.rank}`);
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
  const { url, room, count, pin } = parseArgs();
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

  console.log("Room is playing — simulating missions...");
  for (const player of joined) {
    // eslint-disable-next-line no-await-in-loop
    await playOnePlayer(url, room, player);
  }

  console.log("Done. Open /screen?room=" + room + " to see the final leaderboard.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
