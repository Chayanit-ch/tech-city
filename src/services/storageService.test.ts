import { describe, it, expect, beforeEach } from "vitest";
import { addLocalScore, clearLocalLeaderboard, getLocalLeaderboard, getLocalRank } from "./storageService";

describe("local leaderboard", () => {
  beforeEach(() => {
    clearLocalLeaderboard();
  });

  it("sorts by score descending", () => {
    addLocalScore({ nickname: "Low", score: 100, timeSeconds: 60 });
    addLocalScore({ nickname: "High", score: 400, timeSeconds: 60 });
    addLocalScore({ nickname: "Mid", score: 250, timeSeconds: 60 });
    const board = getLocalLeaderboard();
    expect(board.map((e) => e.nickname)).toEqual(["High", "Mid", "Low"]);
  });

  it("breaks ties by faster time first", () => {
    addLocalScore({ nickname: "Slow", score: 300, timeSeconds: 200 });
    addLocalScore({ nickname: "Fast", score: 300, timeSeconds: 90 });
    const board = getLocalLeaderboard();
    expect(board.map((e) => e.nickname)).toEqual(["Fast", "Slow"]);
  });

  it("keeps only the best score per nickname across replays", () => {
    addLocalScore({ nickname: "Player", score: 200, timeSeconds: 120 });
    addLocalScore({ nickname: "Player", score: 350, timeSeconds: 100 });
    addLocalScore({ nickname: "Player", score: 150, timeSeconds: 80 });
    const board = getLocalLeaderboard();
    expect(board).toHaveLength(1);
    expect(board[0].score).toBe(350);
    expect(board[0].runs).toBe(3);
  });

  it("nickname matching for the best-score upsert is case-insensitive", () => {
    addLocalScore({ nickname: "Player", score: 200, timeSeconds: 120 });
    addLocalScore({ nickname: "player", score: 250, timeSeconds: 100 });
    expect(getLocalLeaderboard()).toHaveLength(1);
  });

  it("computes a 1-indexed rank matching sort order", () => {
    const a = addLocalScore({ nickname: "A", score: 500, timeSeconds: 60 });
    addLocalScore({ nickname: "B", score: 300, timeSeconds: 60 });
    expect(getLocalRank(a.id)).toBe(1);
  });
});
