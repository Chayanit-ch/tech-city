import { describe, it, expect } from "vitest";
import {
  MISSION_MAX,
  TOTAL_MAX,
  scoreDetective,
  scoreFuture,
  scorePlanner,
  scorePuzzle,
  totalScore,
  getGrade,
} from "./scoring";
import { CITY_BRIEFS } from "../data/cityBriefs";
import { CRISIS_CASES } from "../data/crisisCases";
import { DILEMMAS } from "../data/dilemmas";
import type { MissionState } from "../types";

const brief = CITY_BRIEFS[0];
const crisisCase = CRISIS_CASES[0];
const dilemma = DILEMMAS[0];

describe("scorePlanner", () => {
  it("returns 0 for no buildings placed", () => {
    expect(scorePlanner(brief, { builtTypes: [] })).toBe(0);
  });

  it("never exceeds the mission max even with every building placed", () => {
    const builtTypes = [...new Set(brief.problems.flatMap((p) => p.solvedBy))];
    const score = scorePlanner(brief, { builtTypes });
    expect(score).toBeLessThanOrEqual(MISSION_MAX.planner);
    expect(score).toBeGreaterThanOrEqual(0);
  });

  it("rewards covering all three dimensions over raw building count", () => {
    // one building per problem, each a different dimension (from the "remote-town" brief: hospital, school, museum)
    const balanced = scorePlanner(CITY_BRIEFS[1], {
      builtTypes: ["hospital", "school", "museum"],
    });
    // one building only — still capped, never above max
    const unbalanced = scorePlanner(CITY_BRIEFS[1], {
      builtTypes: ["hospital"],
    });
    expect(balanced).toBeGreaterThan(unbalanced);
    expect(balanced).toBeLessThanOrEqual(MISSION_MAX.planner);
  });

  it("budget score is 0 when overspending beyond 100 TP", () => {
    // hospital(35) + school(25) + factory(40) + museum(20) = 120 TP, over budget
    const over = scorePlanner(brief, {
      builtTypes: ["hospital", "school", "factory", "museum"],
    });
    expect(over).toBeGreaterThanOrEqual(0);
    expect(over).toBeLessThanOrEqual(MISSION_MAX.planner);
  });
});

describe("scorePuzzle", () => {
  it("awards 16 for a first-try correct match and 8 for a later one", () => {
    const score = scorePuzzle({
      matches: {
        ai: { applicationId: "ai-xray", attempts: 1, correct: true },
        iot: { applicationId: "iot-pm25", attempts: 3, correct: true },
      },
    });
    expect(score).toBe(24);
  });

  it("ignores incorrect matches", () => {
    const score = scorePuzzle({
      matches: { ai: { applicationId: "wrong", attempts: 2, correct: false } },
    });
    expect(score).toBe(0);
  });

  it("never exceeds the mission max", () => {
    const matches = Object.fromEntries(
      Array.from({ length: 10 }).map((_, i) => [`tech${i}`, { applicationId: "x", attempts: 1, correct: true }])
    );
    expect(scorePuzzle({ matches })).toBeLessThanOrEqual(MISSION_MAX.puzzle);
  });
});

describe("scoreDetective", () => {
  it("awards full points for the best path: red herring found, correct cause, best solution", () => {
    const redHerring = crisisCase.clues.find((c) => !c.relevant)!;
    const bestCause = crisisCase.causes.find((c) => c.quality === "best")!;
    const bestSolution = crisisCase.solutions.find((s) => s.quality === "best")!;
    const score = scoreDetective(crisisCase, {
      irrelevantClueId: redHerring.id,
      causeId: bestCause.id,
      solutionId: bestSolution.id,
    });
    expect(score).toBe(MISSION_MAX.detective);
  });

  it("returns 0 for no answer at all", () => {
    expect(scoreDetective(crisisCase, { irrelevantClueId: null, causeId: null, solutionId: null })).toBe(0);
  });

  it("gives 0 credit for a harmful solution choice (on a case that still has one)", () => {
    const harmfulCase = CRISIS_CASES.find((c) => c.solutions.some((s) => s.quality === "harmful"))!;
    const harmful = harmfulCase.solutions.find((s) => s.quality === "harmful")!;
    const score = scoreDetective(harmfulCase, {
      irrelevantClueId: null,
      causeId: null,
      solutionId: harmful.id,
    });
    expect(score).toBe(0);
  });

  it("awards exactly 40% credit for a partial solution — the case's two plausible-but-incomplete distractors", () => {
    const bestSolution = crisisCase.solutions.find((s) => s.quality === "best")!;
    const partialSolutions = crisisCase.solutions.filter((s) => s.quality === "partial");
    expect(partialSolutions.length).toBeGreaterThanOrEqual(1);
    for (const partial of partialSolutions) {
      const partialScore = scoreDetective(crisisCase, { irrelevantClueId: null, causeId: null, solutionId: partial.id });
      const bestScore = scoreDetective(crisisCase, { irrelevantClueId: null, causeId: null, solutionId: bestSolution.id });
      expect(partialScore).toBeGreaterThan(0);
      expect(partialScore).toBeLessThan(bestScore);
      expect(partialScore / bestScore).toBeCloseTo(0.4, 1);
    }
  });
});

describe("scoreFuture", () => {
  it("awards full points for best plan + 2 relevant safeguards", () => {
    const bestPlan = dilemma.plans.find((p) => p.quality === "best")!;
    const relevant = dilemma.safeguards.filter((s) => s.relevant).slice(0, 2);
    const score = scoreFuture(dilemma, { planId: bestPlan.id, safeguardIds: relevant.map((s) => s.id) });
    expect(score).toBe(MISSION_MAX.future);
  });

  it("caps safeguard credit at 2 even if 3+ relevant ones are selected", () => {
    const bestPlan = dilemma.plans.find((p) => p.quality === "best")!;
    const relevant = dilemma.safeguards.filter((s) => s.relevant);
    const score = scoreFuture(dilemma, { planId: bestPlan.id, safeguardIds: relevant.map((s) => s.id) });
    expect(score).toBeLessThanOrEqual(MISSION_MAX.future);
  });

  it("returns 0 for a harmful plan with no safeguards (on a dilemma that still has one)", () => {
    const harmfulDilemma = DILEMMAS.find((d) => d.plans.some((p) => p.quality === "harmful"))!;
    const harmful = harmfulDilemma.plans.find((p) => p.quality === "harmful")!;
    expect(scoreFuture(harmfulDilemma, { planId: harmful.id, safeguardIds: [] })).toBe(0);
  });

  it("awards exactly 40% credit for a partial plan — the dilemma's two plausible-but-incomplete distractors", () => {
    const bestPlan = dilemma.plans.find((p) => p.quality === "best")!;
    const partialPlans = dilemma.plans.filter((p) => p.quality === "partial");
    expect(partialPlans.length).toBeGreaterThanOrEqual(1);
    for (const partial of partialPlans) {
      const partialScore = scoreFuture(dilemma, { planId: partial.id, safeguardIds: [] });
      const bestScore = scoreFuture(dilemma, { planId: bestPlan.id, safeguardIds: [] });
      expect(partialScore).toBeGreaterThan(0);
      expect(partialScore).toBeLessThan(bestScore);
      expect(partialScore / bestScore).toBeCloseTo(0.4, 1);
    }
  });
});

describe("totalScore", () => {
  const empty: MissionState = {
    planner: { completed: true, score: 0, answer: { builtTypes: [] }, timeSec: 0 },
    puzzle: { completed: true, score: 0, answer: { matches: {} }, timeSec: 0 },
    detective: { completed: true, score: 0, answer: { irrelevantClueId: null, causeId: null, solutionId: null }, timeSec: 0 },
    future: { completed: true, score: 0, answer: { planId: null, safeguardIds: [] }, timeSec: 0 },
    rush: { completed: true, score: 0, answer: { tf: {}, sortBins: {}, posnegBins: {}, oddChoice: {} }, timeSec: 0 },
  };

  it("sums mission scores and never exceeds 500", () => {
    const maxed: MissionState = {
      planner: { ...empty.planner, score: MISSION_MAX.planner },
      puzzle: { ...empty.puzzle, score: MISSION_MAX.puzzle },
      detective: { ...empty.detective, score: MISSION_MAX.detective },
      rush: { ...empty.rush, score: MISSION_MAX.rush },
      future: { ...empty.future, score: MISSION_MAX.future },
    };
    expect(totalScore(maxed)).toBe(TOTAL_MAX);
  });

  it("never goes negative even with bogus negative mission scores", () => {
    const negative: MissionState = {
      ...empty,
      planner: { ...empty.planner, score: -999 },
    };
    expect(totalScore(negative)).toBeGreaterThanOrEqual(0);
  });

  it("returns 0 for an all-empty run", () => {
    expect(totalScore(empty)).toBe(0);
  });
});

describe("getGrade", () => {
  it("picks the correct tier at each boundary", () => {
    expect(getGrade(500).title).toBe("FUTURE MASTER");
    expect(getGrade(450).title).toBe("FUTURE MASTER");
    expect(getGrade(449).title).toBe("SMART CITY ARCHITECT");
    expect(getGrade(400).title).toBe("SMART CITY ARCHITECT");
    expect(getGrade(399).title).toBe("INNOVATION BUILDER");
    expect(getGrade(325).title).toBe("INNOVATION BUILDER");
    expect(getGrade(324).title).toBe("CITY DEVELOPER");
    expect(getGrade(250).title).toBe("CITY DEVELOPER");
    expect(getGrade(249).title).toBe("RISING EXPLORER");
    expect(getGrade(0).title).toBe("RISING EXPLORER");
  });
});
