import { findBuilding } from "../data/buildings";
import type { MissionState, RunContent } from "../types";

export interface ReviewItem {
  title: string;
  detail: string;
  reportRef: string;
}

/** Everything the player got wrong this run, with the correct explanation — for the result screen's "จุดที่ควรทบทวน". */
export function buildReview(run: RunContent, missions: MissionState): ReviewItem[] {
  const items: ReviewItem[] = [];

  for (const problem of run.cityBrief.problems) {
    const solved = problem.solvedBy.some((type) => missions.planner.answer.builtTypes.includes(type));
    if (!solved) {
      const names = problem.solvedBy.map((id) => findBuilding(id)?.name).filter(Boolean).join(" หรือ ");
      items.push({
        title: problem.text,
        detail: `ควรสร้าง ${names} เพื่อแก้ปัญหานี้`,
        reportRef: findBuilding(problem.solvedBy[0])?.reportRef ?? "",
      });
    }
  }

  for (const pair of run.techPairs) {
    const m = missions.puzzle.answer.matches[pair.techId];
    if (!m?.correct) {
      items.push({
        title: pair.label,
        detail: `${pair.application.text} — ${pair.application.explanation}`,
        reportRef: pair.reportRef,
      });
    }
  }

  const chosenSolution = run.crisisCase.solutions.find((s) => s.id === missions.detective.answer.solutionId);
  if (chosenSolution?.quality !== "best") {
    const best = run.crisisCase.solutions.find((s) => s.quality === "best");
    if (best) {
      items.push({ title: run.crisisCase.title, detail: `${best.text} — ${best.feedback}`, reportRef: run.crisisCase.reportRef });
    }
  }

  const chosenPlan = run.dilemma.plans.find((p) => p.id === missions.future.answer.planId);
  if (chosenPlan?.quality !== "best") {
    const best = run.dilemma.plans.find((p) => p.quality === "best");
    if (best) {
      items.push({ title: run.dilemma.title, detail: `${best.text} — ${best.feedback}`, reportRef: run.dilemma.reportRef });
    }
  }

  return items;
}
