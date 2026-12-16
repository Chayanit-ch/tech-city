import { describe, it, expect } from "vitest";
import { pickRun, toRunContentIds } from "./pickRun";
import { CITY_BRIEFS } from "../data/cityBriefs";
import { CRISIS_CASES } from "../data/crisisCases";
import { DILEMMAS } from "../data/dilemmas";

describe("pickRun determinism", () => {
  it("the same seed always produces the same run content", () => {
    const a = pickRun(12345);
    const b = pickRun(12345);
    expect(toRunContentIds(a)).toEqual(toRunContentIds(b));
    expect(a.techPairs.map((t) => t.application.id)).toEqual(b.techPairs.map((t) => t.application.id));
  });

  it("always selects exactly 5 distinct technologies", () => {
    const run = pickRun(42);
    const ids = run.techPairs.map((t) => t.techId);
    expect(ids.length).toBe(5);
    expect(new Set(ids).size).toBe(5);
  });

  it("picks content that actually exists in the data banks", () => {
    const run = pickRun(999);
    expect(CITY_BRIEFS.some((b) => b.id === run.cityBrief.id)).toBe(true);
    expect(CRISIS_CASES.some((c) => c.id === run.crisisCase.id)).toBe(true);
    expect(DILEMMAS.some((d) => d.id === run.dilemma.id)).toBe(true);
  });

  it("different seeds tend to produce different content", () => {
    const seeds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const briefIds = new Set(seeds.map((s) => pickRun(s).cityBrief.id));
    // with 4 city briefs and 10 random seeds, we should see more than one brief show up
    expect(briefIds.size).toBeGreaterThan(1);
  });

  it("honors the exclude list when the pool allows it", () => {
    const first = pickRun(7);
    const second = pickRun(7, { cityBriefId: first.cityBrief.id });
    expect(second.cityBrief.id).not.toBe(first.cityBrief.id);
  });

  /**
   * Regression guard for the room-mode score bug: gameStore.startRoomGame()
   * must call pickRun(seed) with NO exclude, because api/progress.ts and
   * api/submit.ts always call it that way. An exclude list changes how many
   * rng() calls pickDistinct() consumes while shuffling the tech pool, which
   * shifts every pick made afterwards (crisisCase, dilemma) — so if only one
   * side ever passes an exclude list again, this test documents exactly why
   * that desyncs the two sides' content from the same seed.
   */
  it("passing an exclude list on only one side desyncs crisisCase/dilemma from the same seed (why room mode must never do this)", () => {
    const seed = 424242;
    const previousRun = pickRun(999001);
    const exclude = toRunContentIds(previousRun);

    const withExclude = pickRun(seed, exclude);
    const withoutExclude = pickRun(seed);

    // This is the bug, demonstrated: same seed, different exclude usage,
    // different crisis case and dilemma end up selected.
    expect(withExclude.crisisCase.id).not.toBe(withoutExclude.crisisCase.id);
    expect(withExclude.dilemma.id).not.toBe(withoutExclude.dilemma.id);

    // The fix: both sides calling pickRun(seed) with no exclude always agree.
    const clientSide = pickRun(seed);
    const serverSide = pickRun(seed);
    expect(clientSide.crisisCase.id).toBe(serverSide.crisisCase.id);
    expect(clientSide.dilemma.id).toBe(serverSide.dilemma.id);
    expect(toRunContentIds(clientSide)).toEqual(toRunContentIds(serverSide));
  });
});
