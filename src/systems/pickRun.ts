import type { RunContent, RunContentIds, SelectedTechPair, TechId } from "../types/index.js";
import { CITY_BRIEFS } from "../data/cityBriefs.js";
import { TECH_POOL } from "../data/techPairs.js";
import { CRISIS_CASES } from "../data/crisisCases.js";
import { DILEMMAS } from "../data/dilemmas.js";
import { mulberry32, pickDistinct, pickOne } from "./rng.js";

const TECH_COUNT = 5;

export interface PickRunExclude {
  cityBriefId?: string;
  techIds?: TechId[];
  crisisCaseId?: string;
  dilemmaId?: string;
}

/**
 * Pure and deterministic: the same seed always produces the same RunContent.
 * Shared by the client and the /api serverless functions so scores can be
 * recomputed server-side from nothing but the seed.
 */
export function pickRun(seed: number, exclude: PickRunExclude = {}): RunContent {
  const rng = mulberry32(seed);

  const cityBrief = pickOne(rng, CITY_BRIEFS, exclude.cityBriefId ? [exclude.cityBriefId] : []);

  const selectedTechs = pickDistinct(rng, TECH_POOL, TECH_COUNT, exclude.techIds ?? []);
  const techPairs: SelectedTechPair[] = selectedTechs.map((entry) => {
    const application = entry.applications[Math.floor(rng() * entry.applications.length)];
    return {
      techId: entry.techId,
      label: entry.label,
      reportRef: entry.reportRef,
      application,
    };
  });

  const crisisCase = pickOne(rng, CRISIS_CASES, exclude.crisisCaseId ? [exclude.crisisCaseId] : []);
  const dilemma = pickOne(rng, DILEMMAS, exclude.dilemmaId ? [exclude.dilemmaId] : []);

  return { seed, cityBrief, techPairs, crisisCase, dilemma };
}

export function toRunContentIds(run: RunContent): RunContentIds {
  return {
    cityBriefId: run.cityBrief.id,
    techIds: run.techPairs.map((t) => t.techId),
    crisisCaseId: run.crisisCase.id,
    dilemmaId: run.dilemma.id,
  };
}
