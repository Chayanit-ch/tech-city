import { describe, it, expect } from "vitest";
import { getItemCatalog, lookupItem } from "./itemCatalog";
import { pickRun } from "./pickRun";
import { TF_ITEMS } from "../data/knowledgeRush";

describe("itemCatalog", () => {
  it("resolves every Rush TF item with a label, correctAnswer, and reportRef", () => {
    for (const item of TF_ITEMS) {
      const entry = lookupItem(item.id);
      expect(entry, item.id).not.toBeNull();
      expect(entry!.label).toBeTruthy();
      expect(entry!.correctAnswer).toBeTruthy();
      expect(entry!.reportRef).toBeTruthy();
      expect(entry!.correctOptionId).toBe(String(item.answer));
    }
  });

  it("resolves every item id pickRun ever produces (M3 clue/cause/solution, M4 plan/safeguard, rush)", () => {
    for (let seed = 0; seed < 50; seed++) {
      const run = pickRun(seed);
      expect(lookupItem(`${run.crisisCase.id}:cause`), `cause ${seed}`).not.toBeNull();
      expect(lookupItem(`${run.crisisCase.id}:solution`), `solution ${seed}`).not.toBeNull();
      expect(lookupItem(`${run.dilemma.id}:plan`), `plan ${seed}`).not.toBeNull();
      for (const sg of run.dilemma.safeguards) {
        expect(lookupItem(sg.id), `safeguard ${sg.id}`).not.toBeNull();
      }
      for (const id of [...run.rush.tfIds, ...run.rush.sortCardIds, ...run.rush.posnegCardIds, ...run.rush.oddIds]) {
        expect(lookupItem(id), `rush item ${id}`).not.toBeNull();
      }
    }
  });

  it("the catalog is non-empty and cached across calls", () => {
    const a = getItemCatalog();
    const b = getItemCatalog();
    expect(a).toBe(b);
    expect(a.size).toBeGreaterThan(20);
  });
});
