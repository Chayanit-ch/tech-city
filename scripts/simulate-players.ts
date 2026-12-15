/**
 * Simulates a classroom's worth of players hitting the real /api/start and
 * /api/submit endpoints, so you can test the /screen projector view and the
 * /host dashboard before class without 30 actual phones.
 *
 * Usage:
 *   npx tsx scripts/simulate-players.ts --url=https://your-site.vercel.app --room=TC7K --count=30
 *
 * Requires a room that already exists and is open (create one first via /host).
 */
import { pickRun } from "../src/systems/pickRun";
import type { BuildingType, DetectiveAnswer, FutureAnswer, PlannerAnswer, PuzzleAnswer, RunContent } from "../src/types";

interface Args {
  url: string;
  room: string;
  count: number;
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
  return { url: url.replace(/\/$/, ""), room, count };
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

async function simulateOnePlayer(baseUrl: string, roomCode: string, index: number) {
  const nickname = `Bot${String(index + 1).padStart(2, "0")}`;
  const tier = pickTier();

  const startRes = await fetch(`${baseUrl}/api/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ roomCode, nickname }),
  });
  if (!startRes.ok) {
    const err = (await startRes.json().catch(() => ({}))) as { error?: string };
    console.warn(`[${nickname}] start failed: ${startRes.status} ${err.error ?? ""}`);
    return;
  }
  const { sessionId, seed } = (await startRes.json()) as { sessionId: string; seed: number };
  const run = pickRun(seed);

  const answers = {
    planner: simulatePlanner(run, tier),
    puzzle: simulatePuzzle(run, tier),
    detective: simulateDetective(run, tier),
    future: simulateFuture(run, tier),
  };
  const missionTimeSec = Math.round(90 + Math.random() * 150);

  // pretend to spend some wall-clock time playing, so the server's plausibility check passes
  await new Promise((r) => setTimeout(r, 1200 + Math.random() * 800));

  const submitRes = await fetch(`${baseUrl}/api/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ roomCode, sessionId, answers, missionTimeSec }),
  });
  if (!submitRes.ok) {
    const err = (await submitRes.json().catch(() => ({}))) as { error?: string };
    console.warn(`[${nickname}] submit failed: ${submitRes.status} ${err.error ?? ""}`);
    return;
  }
  const result = (await submitRes.json()) as { totalScore: number; rank: number | null };
  console.log(`[${nickname}] (${tier}) score=${result.totalScore} rank=${result.rank}`);
}

async function main() {
  const { url, room, count } = parseArgs();
  console.log(`Simulating ${count} players in room ${room} against ${url}...`);
  for (let i = 0; i < count; i++) {
    // sequential on purpose: keeps server load gentle and logs readable
    // eslint-disable-next-line no-await-in-loop
    await simulateOnePlayer(url, room, i);
  }
  console.log("Done. Open /screen?room=" + room + " to see the live leaderboard.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
