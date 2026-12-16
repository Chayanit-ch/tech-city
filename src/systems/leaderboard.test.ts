import { describe, it, expect } from "vitest";
import { displayScore, compareByScore, type ScoredPlayer } from "./leaderboard";

function player(overrides: Partial<ScoredPlayer>): ScoredPlayer {
  return { state: "playing", bestScore: 0, liveScore: 0, bestTimeSec: 0, ...overrides };
}

describe("displayScore", () => {
  it("shows bestScore for a finished player, ignoring a stale liveScore", () => {
    expect(displayScore(player({ state: "finished", bestScore: 300, liveScore: 50 }))).toBe(300);
  });

  it("shows liveScore while still playing, once it overtakes a prior bestScore", () => {
    expect(displayScore(player({ state: "playing", bestScore: 100, liveScore: 250 }))).toBe(250);
  });

  it("falls back to the prior bestScore while playing if liveScore hasn't caught up yet", () => {
    expect(displayScore(player({ state: "playing", bestScore: 400, liveScore: 50 }))).toBe(400);
  });

  it("uses liveScore (via the max-with-bestScore fallback) for an incomplete run", () => {
    expect(displayScore(player({ state: "incomplete", bestScore: 0, liveScore: 180 }))).toBe(180);
  });

  it("an incomplete run doesn't hide a better score from a previous finished round", () => {
    expect(displayScore(player({ state: "incomplete", bestScore: 300, liveScore: 90 }))).toBe(300);
  });
});

describe("compareByScore", () => {
  it("sorts by displayScore descending", () => {
    const players = [player({ bestScore: 100, state: "finished" }), player({ bestScore: 300, state: "finished" })];
    expect(players.sort(compareByScore).map((p) => p.bestScore)).toEqual([300, 100]);
  });

  it("breaks a score tie by the faster bestTimeSec", () => {
    const slow = player({ bestScore: 300, state: "finished", bestTimeSec: 200 });
    const fast = player({ bestScore: 300, state: "finished", bestTimeSec: 120 });
    expect([slow, fast].sort(compareByScore)).toEqual([fast, slow]);
  });

  it("this exact function is what /screen, /host, and /api/submit's rank all import — a regression here is a regression everywhere", () => {
    const a = player({ state: "finished", bestScore: 500, bestTimeSec: 100 });
    const b = player({ state: "incomplete", bestScore: 0, liveScore: 500, bestTimeSec: 999 });
    // same displayScore (500) — the one with the real recorded time wins the tiebreak
    expect([b, a].sort(compareByScore)).toEqual([a, b]);
  });
});
