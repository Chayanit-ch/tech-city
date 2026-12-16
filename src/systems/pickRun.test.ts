import { describe, it, expect } from "vitest";
import { pickRun, toRunContentIds } from "./pickRun";
import { CITY_BRIEFS } from "../data/cityBriefs";
import { CRISIS_CASES } from "../data/crisisCases";
import { DILEMMAS } from "../data/dilemmas";
import { TF_ITEMS, SORT_CARDS, POSNEG_CARDS, ODD_ITEMS } from "../data/knowledgeRush";
import { CASE_DIM, DILEMMA_DIM, ALL_DIMS } from "../data/coverage";
import type { Dim } from "../types";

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
    const previousRun = pickRun(999001);
    const exclude = toRunContentIds(previousRun);

    // This is the bug, demonstrated: for at least one seed, the same seed
    // with vs. without an exclude list ends up picking different content —
    // exactly which seed diverges shifts whenever the selection algorithm
    // changes, so search for one instead of hardcoding it.
    const diverged = Array.from({ length: 200 }, (_, seed) => {
      const withExclude = pickRun(seed, exclude);
      const withoutExclude = pickRun(seed);
      return withExclude.crisisCase.id !== withoutExclude.crisisCase.id || withExclude.dilemma.id !== withoutExclude.dilemma.id;
    }).some(Boolean);
    expect(diverged).toBe(true);

    // The fix: both sides calling pickRun(seed) with no exclude always agree.
    const seed = 424242;
    const clientSide = pickRun(seed);
    const serverSide = pickRun(seed);
    expect(clientSide.crisisCase.id).toBe(serverSide.crisisCase.id);
    expect(clientSide.dilemma.id).toBe(serverSide.dilemma.id);
    expect(toRunContentIds(clientSide)).toEqual(toRunContentIds(serverSide));
  });
});

const TF_BY_ID = new Map(TF_ITEMS.map((i) => [i.id, i]));
const ODD_BY_ID = new Map(ODD_ITEMS.map((i) => [i.id, i]));

/** Independently recomputes dimension coverage from the OUTPUT of pickRun — a black-box check, not a mirror of the selection algorithm. */
function dimCoverage(run: ReturnType<typeof pickRun>): Record<Dim, number> {
  const count: Record<Dim, number> = { career: 0, society: 0, culture: 0, ethics: 0 };
  count[CASE_DIM[run.crisisCase.id]]++;
  count[DILEMMA_DIM[run.dilemma.id]]++;
  count.ethics++; // the pos/neg "benefit vs impact" round is always ethics-flavored
  for (const id of run.rush.tfIds) count[TF_BY_ID.get(id)!.dim]++;
  for (const id of run.rush.oddIds) count[ODD_BY_ID.get(id)!.dim]++;
  return count;
}

describe("Knowledge Rush selection", () => {
  it("every run has 4 TF ids, 4 sort cards, 4 pos/neg cards, 2 odd ids", () => {
    const run = pickRun(55);
    expect(run.rush.tfIds).toHaveLength(4);
    expect(run.rush.sortCardIds).toHaveLength(4);
    expect(run.rush.posnegCardIds).toHaveLength(4);
    expect(run.rush.oddIds).toHaveLength(2);
  });

  it("TF selection is always exactly 2 true + 2 false", () => {
    for (let seed = 0; seed < 300; seed++) {
      const run = pickRun(seed);
      const trueCount = run.rush.tfIds.filter((id) => TF_BY_ID.get(id)!.answer === true).length;
      expect(trueCount, `seed ${seed}`).toBe(2);
      expect(run.rush.tfIds.length - trueCount, `seed ${seed}`).toBe(2);
    }
  });

  it("sort round always has at least one card per bin (career/society/culture)", () => {
    for (let seed = 0; seed < 300; seed++) {
      const run = pickRun(seed);
      const bins = new Set(run.rush.sortCardIds.map((id) => SORT_CARDS.find((c) => c.id === id)!.bin));
      expect(bins.size, `seed ${seed}`).toBe(3);
    }
  });

  it("pos/neg round is always exactly 2 positive + 2 negative", () => {
    for (let seed = 0; seed < 300; seed++) {
      const run = pickRun(seed);
      const posCount = run.rush.posnegCardIds.filter((id) => POSNEG_CARDS.find((c) => c.id === id)!.bin === "pos").length;
      expect(posCount, `seed ${seed}`).toBe(2);
    }
  });
});

describe("coverage rule (1000 seeds)", () => {
  it("M3 and M4 never come from the same dimension in one run", () => {
    for (let seed = 0; seed < 1000; seed++) {
      const run = pickRun(seed);
      expect(CASE_DIM[run.crisisCase.id], `seed ${seed}`).not.toBe(DILEMMA_DIM[run.dilemma.id]);
    }
  });

  it("across M3 + M4 + Rush, every dimension is touched at least twice", () => {
    for (let seed = 0; seed < 1000; seed++) {
      const run = pickRun(seed);
      const coverage = dimCoverage(run);
      for (const dim of ALL_DIMS) {
        expect(coverage[dim], `seed ${seed}, dim ${dim} (coverage=${JSON.stringify(coverage)})`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it("every item in the Knowledge Rush bank is reachable across 1000 seeds", () => {
    const seenTf = new Set<string>();
    const seenSort = new Set<string>();
    const seenPosneg = new Set<string>();
    const seenOdd = new Set<string>();
    for (let seed = 0; seed < 1000; seed++) {
      const run = pickRun(seed);
      run.rush.tfIds.forEach((id) => seenTf.add(id));
      run.rush.sortCardIds.forEach((id) => seenSort.add(id));
      run.rush.posnegCardIds.forEach((id) => seenPosneg.add(id));
      run.rush.oddIds.forEach((id) => seenOdd.add(id));
    }
    const missingTf = TF_ITEMS.map((i) => i.id).filter((id) => !seenTf.has(id));
    const missingSort = SORT_CARDS.map((c) => c.id).filter((id) => !seenSort.has(id));
    const missingPosneg = POSNEG_CARDS.map((c) => c.id).filter((id) => !seenPosneg.has(id));
    const missingOdd = ODD_ITEMS.map((i) => i.id).filter((id) => !seenOdd.has(id));
    expect(missingTf, "unreachable TF items").toEqual([]);
    expect(missingSort, "unreachable sort cards").toEqual([]);
    expect(missingPosneg, "unreachable pos/neg cards").toEqual([]);
    expect(missingOdd, "unreachable odd items").toEqual([]);
  });

  it("every coverage-tagged M3 case and M4 dilemma is reachable across 1000 seeds", () => {
    const seenCase = new Set<string>();
    const seenDilemma = new Set<string>();
    for (let seed = 0; seed < 1000; seed++) {
      const run = pickRun(seed);
      seenCase.add(run.crisisCase.id);
      seenDilemma.add(run.dilemma.id);
    }
    expect([...Object.keys(CASE_DIM)].filter((id) => !seenCase.has(id))).toEqual([]);
    expect([...Object.keys(DILEMMA_DIM)].filter((id) => !seenDilemma.has(id))).toEqual([]);
  });
});
