import { findBuilding } from "../data/buildings.js";
import { TF_ITEMS, SORT_CARDS, POSNEG_CARDS, ODD_ITEMS } from "../data/knowledgeRush.js";
import { BUILDING_DIM, CASE_DIM, DILEMMA_DIM, techDim } from "../data/coverage.js";
import type {
  Dim,
  DetectiveAnswer,
  FutureAnswer,
  MissionId,
  PlannerAnswer,
  PuzzleAnswer,
  RunContent,
  RushAnswer,
} from "../types/index.js";

/** One gradable item's outcome for a single player's answer, ready to fold into itemStats via FieldValue.increment. */
export interface ItemHit {
  itemId: string;
  correct: boolean;
  /** The option the player picked (or "none" if they left it unanswered) — tallied per-item so the host can show "most common wrong answer". */
  chosenOptionId: string;
  reportRef: string;
  dim: Dim;
}

function plannerHits(run: RunContent, answer: PlannerAnswer): ItemHit[] {
  return run.cityBrief.problems.map((problem) => {
    const correct = problem.solvedBy.some((t) => answer.builtTypes.includes(t));
    const building = findBuilding(problem.solvedBy[0]);
    return {
      itemId: problem.id,
      correct,
      chosenOptionId: correct ? problem.solvedBy.find((t) => answer.builtTypes.includes(t))! : answer.builtTypes[0] ?? "none",
      reportRef: building?.reportRef ?? "",
      dim: BUILDING_DIM[problem.solvedBy[0]] ?? "career",
    };
  });
}

function puzzleHits(run: RunContent, answer: PuzzleAnswer): ItemHit[] {
  return run.techPairs.map((pair) => {
    const m = answer.matches[pair.techId];
    return {
      itemId: pair.techId,
      correct: Boolean(m?.correct),
      chosenOptionId: m?.applicationId ?? "none",
      reportRef: pair.reportRef,
      dim: techDim(pair.techId),
    };
  });
}

function detectiveHits(run: RunContent, answer: DetectiveAnswer): ItemHit[] {
  const { crisisCase } = run;
  const dim = CASE_DIM[crisisCase.id] ?? "society";
  const hits: ItemHit[] = [];

  const redHerring = crisisCase.clues.find((c) => !c.relevant);
  if (redHerring) {
    hits.push({
      itemId: `${crisisCase.id}:clue`,
      correct: answer.irrelevantClueId === redHerring.id,
      chosenOptionId: answer.irrelevantClueId ?? "none",
      reportRef: crisisCase.reportRef,
      dim,
    });
  }

  const cause = crisisCase.causes.find((c) => c.id === answer.causeId);
  hits.push({
    itemId: `${crisisCase.id}:cause`,
    correct: cause?.quality === "best",
    chosenOptionId: answer.causeId ?? "none",
    reportRef: crisisCase.reportRef,
    dim,
  });

  const solution = crisisCase.solutions.find((s) => s.id === answer.solutionId);
  hits.push({
    itemId: `${crisisCase.id}:solution`,
    correct: solution?.quality === "best",
    chosenOptionId: answer.solutionId ?? "none",
    reportRef: crisisCase.reportRef,
    dim,
  });

  return hits;
}

function futureHits(run: RunContent, answer: FutureAnswer): ItemHit[] {
  const { dilemma } = run;
  const dim = DILEMMA_DIM[dilemma.id] ?? "culture";
  const hits: ItemHit[] = [];

  const plan = dilemma.plans.find((p) => p.id === answer.planId);
  hits.push({
    itemId: `${dilemma.id}:plan`,
    correct: plan?.quality === "best",
    chosenOptionId: answer.planId ?? "none",
    reportRef: dilemma.reportRef,
    dim,
  });

  for (const sg of dilemma.safeguards) {
    const selected = answer.safeguardIds.includes(sg.id);
    hits.push({
      itemId: sg.id,
      correct: selected === sg.relevant,
      chosenOptionId: selected ? "selected" : "not-selected",
      reportRef: dilemma.reportRef,
      dim,
    });
  }

  return hits;
}

function rushHits(run: RunContent, answer: RushAnswer): ItemHit[] {
  const hits: ItemHit[] = [];
  for (const id of run.rush.tfIds) {
    const item = TF_ITEMS.find((i) => i.id === id)!;
    const chosen = answer.tf[id];
    hits.push({
      itemId: id,
      correct: chosen === item.answer,
      chosenOptionId: chosen === null || chosen === undefined ? "none" : String(chosen),
      reportRef: item.reportRef,
      dim: item.dim,
    });
  }
  for (const id of run.rush.sortCardIds) {
    const card = SORT_CARDS.find((c) => c.id === id)!;
    const chosen = answer.sortBins[id];
    hits.push({ itemId: id, correct: chosen === card.bin, chosenOptionId: chosen ?? "none", reportRef: card.reportRef, dim: card.bin });
  }
  for (const id of run.rush.posnegCardIds) {
    const card = POSNEG_CARDS.find((c) => c.id === id)!;
    const chosen = answer.posnegBins[id];
    // Benefit/impact cards are inherently ethics-flavored (see coverage.ts).
    hits.push({ itemId: id, correct: chosen === card.bin, chosenOptionId: chosen ?? "none", reportRef: card.reportRef, dim: "ethics" });
  }
  for (const id of run.rush.oddIds) {
    const item = ODD_ITEMS.find((i) => i.id === id)!;
    const chosen = answer.oddChoice[id];
    hits.push({
      itemId: id,
      correct: chosen === item.oddIndex,
      chosenOptionId: chosen === null || chosen === undefined ? "none" : String(chosen),
      reportRef: item.reportRef,
      dim: item.dim,
    });
  }
  return hits;
}

/** Computes every gradable item's hit/miss outcome for one mission's answer, for folding into rooms/{code}/itemStats/{itemId}. */
export function computeItemHits(missionId: MissionId, run: RunContent, answer: unknown): ItemHit[] {
  if (missionId === "planner") return plannerHits(run, answer as PlannerAnswer);
  if (missionId === "puzzle") return puzzleHits(run, answer as PuzzleAnswer);
  if (missionId === "detective") return detectiveHits(run, answer as DetectiveAnswer);
  if (missionId === "future") return futureHits(run, answer as FutureAnswer);
  return rushHits(run, answer as RushAnswer);
}
