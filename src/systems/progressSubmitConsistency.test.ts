import { describe, expect, it } from "vitest";
import { pickRun } from "./pickRun";
import { scoreDetective, scoreFuture, scorePlanner, scorePuzzle } from "./scoring";
import type { DetectiveAnswer, FutureAnswer, PlannerAnswer, PuzzleAnswer } from "../types";

/**
 * api/progress.ts scores one mission at a time as the player finishes it
 * (for the live projector); api/submit.ts re-scores everything from the
 * same stored answers at the end. Both call pickRun(seed) + the same
 * scoring.ts functions, so for a fixed seed+answer they must always agree —
 * this is the guarantee the whole "live score now, authoritative score at
 * the end" design depends on.
 */
describe("progress vs submit scoring consistency", () => {
  const seed = 123456;

  const plannerAnswer: PlannerAnswer = { builtTypes: ["hospital", "school"] };
  const puzzleAnswer: PuzzleAnswer = {
    matches: { ai: { applicationId: "x", attempts: 1, correct: true } },
  };
  const detectiveAnswer: DetectiveAnswer = { irrelevantClueId: null, causeId: null, solutionId: null };
  const futureAnswer: FutureAnswer = { planId: null, safeguardIds: [] };

  it("scores the same mission identically across two independent pickRun(seed) calls", () => {
    const runA = pickRun(seed);
    const runB = pickRun(seed); // simulates progress.ts and submit.ts each calling pickRun independently

    expect(scorePlanner(runA.cityBrief, plannerAnswer)).toBe(scorePlanner(runB.cityBrief, plannerAnswer));
    expect(scorePuzzle(puzzleAnswer)).toBe(scorePuzzle(puzzleAnswer));
    expect(scoreDetective(runA.crisisCase, detectiveAnswer)).toBe(scoreDetective(runB.crisisCase, detectiveAnswer));
    expect(scoreFuture(runA.dilemma, futureAnswer)).toBe(scoreFuture(runB.dilemma, futureAnswer));
  });

  it("sums per-mission progress scores to the same total submit.ts would compute", () => {
    const run = pickRun(seed);
    const perMission = {
      planner: scorePlanner(run.cityBrief, plannerAnswer),
      puzzle: scorePuzzle(puzzleAnswer),
      detective: scoreDetective(run.crisisCase, detectiveAnswer),
      future: scoreFuture(run.dilemma, futureAnswer),
    };
    const liveScoreAfterEachProgressCall =
      perMission.planner + perMission.puzzle + perMission.detective + perMission.future;

    // submit.ts recomputes from the same stored answers against a fresh pickRun(seed)
    const runAtSubmit = pickRun(seed);
    const submitTotal =
      scorePlanner(runAtSubmit.cityBrief, plannerAnswer) +
      scorePuzzle(puzzleAnswer) +
      scoreDetective(runAtSubmit.crisisCase, detectiveAnswer) +
      scoreFuture(runAtSubmit.dilemma, futureAnswer);

    expect(submitTotal).toBe(liveScoreAfterEachProgressCall);
  });
});
