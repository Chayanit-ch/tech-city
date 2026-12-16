import type { Dim, RunContent, RunContentIds, SelectedTechPair, TechId } from "../types/index.js";
import { CITY_BRIEFS } from "../data/cityBriefs.js";
import { TECH_POOL } from "../data/techPairs.js";
import { CRISIS_CASES } from "../data/crisisCases.js";
import { DILEMMAS } from "../data/dilemmas.js";
import { TF_ITEMS, SORT_CARDS, POSNEG_CARDS, ODD_ITEMS } from "../data/knowledgeRush.js";
import { ALL_DIMS, CASE_DIM, DILEMMA_DIM } from "../data/coverage.js";
import { mulberry32, pickDistinct, pickOne, shuffle } from "./rng.js";

const TECH_COUNT = 5;

export interface PickRunExclude {
  cityBriefId?: string;
  techIds?: TechId[];
  crisisCaseId?: string;
  dilemmaId?: string;
}

/** The report's 6 M3 cases, keyed by the dimension they cover. */
const CASES_BY_DIM: Record<Dim, (typeof CRISIS_CASES)[number][]> = { career: [], society: [], culture: [], ethics: [] };
for (const c of CRISIS_CASES) if (CASE_DIM[c.id]) CASES_BY_DIM[CASE_DIM[c.id]].push(c);
const CASE_DIMS_AVAILABLE = ALL_DIMS.filter((d) => CASES_BY_DIM[d].length > 0);

/** The report's 4 M4 dilemmas, keyed by the dimension they cover. */
const DILEMMAS_BY_DIM: Record<Dim, (typeof DILEMMAS)[number][]> = { career: [], society: [], culture: [], ethics: [] };
for (const d of DILEMMAS) if (DILEMMA_DIM[d.id]) DILEMMAS_BY_DIM[DILEMMA_DIM[d.id]].push(d);
const DILEMMA_DIMS_AVAILABLE = ALL_DIMS.filter((d) => DILEMMAS_BY_DIM[d].length > 0);

function pickDim(rng: () => number, pool: Dim[], exclude?: Dim): Dim {
  const candidates = exclude ? pool.filter((d) => d !== exclude) : pool;
  const source = candidates.length > 0 ? candidates : pool;
  return source[Math.floor(rng() * source.length)];
}

/**
 * Greedily picks `count` items (respecting a true/false or similar binary
 * budget when `polarityOf` is given) from `pool`, first covering every
 * dimension still short of `need[dim]`, then filling the rest at random —
 * this is what guarantees pickRun's coverage rule without ever starving the
 * true/false (or pos/neg) balance a round also requires.
 */
function pickCoveringDim<T extends { id: string; dim: Dim }>(
  rng: () => number,
  pool: readonly T[],
  count: number,
  need: Record<Dim, number>,
  polaritySlots?: { of: (item: T) => boolean; trueSlots: number; falseSlots: number }
): T[] {
  const remaining = shuffle(rng, pool);
  const picked: T[] = [];
  const pickedIds = new Set<string>();
  let trueSlots = polaritySlots?.trueSlots ?? Infinity;
  let falseSlots = polaritySlots?.falseSlots ?? Infinity;

  const canTake = (item: T) => {
    if (!polaritySlots) return true;
    return polaritySlots.of(item) ? trueSlots > 0 : falseSlots > 0;
  };
  const take = (item: T) => {
    picked.push(item);
    pickedIds.add(item.id);
    if (polaritySlots) {
      if (polaritySlots.of(item)) trueSlots--;
      else falseSlots--;
    }
  };

  // Pass 1: cover every dimension still under its need, in shuffled order.
  for (const dim of shuffle(rng, ALL_DIMS)) {
    while (need[dim] > 0 && picked.length < count) {
      const candidate = remaining.find((it) => !pickedIds.has(it.id) && it.dim === dim && canTake(it));
      if (!candidate) break;
      take(candidate);
      need[dim]--;
    }
  }
  // Pass 2: fill any remaining slots at random (still respecting polarity).
  for (const item of remaining) {
    if (picked.length >= count) break;
    if (pickedIds.has(item.id) || !canTake(item)) continue;
    take(item);
    need[item.dim]--;
  }
  return picked;
}

/**
 * Pure and deterministic: the same seed always produces the same RunContent.
 * Shared by the client and the /api serverless functions so scores can be
 * recomputed server-side from nothing but the seed.
 *
 * Also enforces the coverage rule: across Mission 3 + Mission 4 + Knowledge
 * Rush, every one of the 4 development dimensions (career/society/culture/
 * ethics) is touched at least twice, and Mission 3 and Mission 4 never come
 * from the same dimension in the same run.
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

  // Mission 3's dimension is free; Mission 4's is then constrained to differ
  // from it (M4's pool only spans culture/ethics, so the only real conflict
  // is both landing on ethics).
  const m3Dim = pickDim(rng, CASE_DIMS_AVAILABLE);
  const m4Dim = pickDim(rng, DILEMMA_DIMS_AVAILABLE, m3Dim === "ethics" ? "ethics" : undefined);

  const crisisCase = pickOne(rng, CASES_BY_DIM[m3Dim], exclude.crisisCaseId ? [exclude.crisisCaseId] : []);
  const dilemma = pickOne(rng, DILEMMAS_BY_DIM[m4Dim], exclude.dilemmaId ? [exclude.dilemmaId] : []);

  // Coverage tally before Rush: M3 + M4 contribute one point each to their
  // dimension, and the pos/neg "benefit vs impact" round is always ethics-
  // flavored (matches the coverage table's "p/n cards" ethics entry), so it
  // contributes a guaranteed point too.
  const need: Record<Dim, number> = { career: 2, society: 2, culture: 2, ethics: 2 };
  need[m3Dim] = Math.max(0, need[m3Dim] - 1);
  need[m4Dim] = Math.max(0, need[m4Dim] - 1);
  need.ethics = Math.max(0, need.ethics - 1);

  // `need` is mutated in place by pickCoveringDim (both its targeted pass
  // and its random fill pass decrement it), so by the time ODD selection
  // runs, `need` already reflects every dimension point the TF picks above
  // covered.
  const tfPicked = pickCoveringDim(rng, TF_ITEMS, 4, need, {
    of: (item) => item.answer === true,
    trueSlots: 2,
    falseSlots: 2,
  });
  const oddPicked = pickCoveringDim(rng, ODD_ITEMS, 2, need);

  // Sort round: 4 cards, at least one from each of the 3 bins.
  const sortByBin = { career: SORT_CARDS.filter((c) => c.bin === "career"), society: SORT_CARDS.filter((c) => c.bin === "society"), culture: SORT_CARDS.filter((c) => c.bin === "culture") };
  const sortPicked: typeof SORT_CARDS = [];
  for (const bin of shuffle(rng, ["career", "society", "culture"] as const)) {
    const pool = sortByBin[bin].filter((c) => !sortPicked.some((p) => p.id === c.id));
    if (pool.length > 0) sortPicked.push(pool[Math.floor(rng() * pool.length)]);
  }
  const sortRest = shuffle(rng, SORT_CARDS.filter((c) => !sortPicked.some((p) => p.id === c.id)));
  while (sortPicked.length < 4 && sortRest.length > 0) sortPicked.push(sortRest.shift()!);

  // Pos/neg round: 2 positive + 2 negative.
  const posPicked = pickDistinct(rng, POSNEG_CARDS.filter((c) => c.bin === "pos"), 2);
  const negPicked = pickDistinct(rng, POSNEG_CARDS.filter((c) => c.bin === "neg"), 2);

  const rush = {
    tfIds: tfPicked.map((i) => i.id),
    sortCardIds: sortPicked.map((c) => c.id),
    posnegCardIds: [...posPicked, ...negPicked].map((c) => c.id),
    oddIds: oddPicked.map((i) => i.id),
  };

  return { seed, cityBrief, techPairs, crisisCase, dilemma, rush };
}

export function toRunContentIds(run: RunContent): RunContentIds {
  return {
    cityBriefId: run.cityBrief.id,
    techIds: run.techPairs.map((t) => t.techId),
    crisisCaseId: run.crisisCase.id,
    dilemmaId: run.dilemma.id,
    rush: run.rush,
  };
}
