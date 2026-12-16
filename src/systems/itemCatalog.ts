import { findBuilding } from "../data/buildings.js";
import { CITY_BRIEFS } from "../data/cityBriefs.js";
import { TECH_POOL } from "../data/techPairs.js";
import { CRISIS_CASES } from "../data/crisisCases.js";
import { DILEMMAS } from "../data/dilemmas.js";
import { TF_ITEMS, SORT_CARDS, POSNEG_CARDS, ODD_ITEMS } from "../data/knowledgeRush.js";

/** Static, question-shaped description of a gradable item — for the host's "สรุป" tab and /screen's discussion card, independent of any particular seed/run. */
export interface ItemCatalogEntry {
  label: string;
  correctAnswer: string;
  /** Matches the `chosenOptionId` keys in itemStats.optionCounts — lets the host UI tell "most common WRONG answer" apart from the correct one. */
  correctOptionId: string;
  explain: string;
  reportRef: string;
}

const BIN_LABEL_TH: Record<string, string> = { career: "อาชีพ", society: "สังคม", culture: "วัฒนธรรม", pos: "ผลดี", neg: "ผลกระทบ" };

function buildCatalog(): Map<string, ItemCatalogEntry> {
  const catalog = new Map<string, ItemCatalogEntry>();

  for (const brief of CITY_BRIEFS) {
    for (const problem of brief.problems) {
      const building = findBuilding(problem.solvedBy[0]);
      catalog.set(problem.id, {
        label: problem.text,
        correctAnswer: building?.name ?? problem.solvedBy[0],
        correctOptionId: problem.solvedBy[0],
        explain: `แก้ได้ด้วย ${building?.name ?? problem.solvedBy[0]}`,
        reportRef: building?.reportRef ?? "",
      });
    }
  }

  for (const entry of TECH_POOL) {
    // The correct applicationId varies per run (randomly chosen from the
    // tech's application pool each time), so there's no single fixed
    // correctOptionId to compare against here — "most common wrong answer"
    // for puzzle pairs is therefore left for the host UI to skip.
    catalog.set(entry.techId, {
      label: `จับคู่เทคโนโลยี ${entry.label} กับการใช้งานที่ถูกต้อง`,
      correctAnswer: entry.label,
      correctOptionId: "",
      explain: `${entry.label} ใช้สำหรับงานที่เกี่ยวข้องกับการประมวลผล/วิเคราะห์ตามบริบทของโจทย์`,
      reportRef: entry.reportRef,
    });
  }

  for (const c of CRISIS_CASES) {
    const redHerring = c.clues.find((cl) => !cl.relevant);
    if (redHerring) {
      catalog.set(`${c.id}:clue`, {
        label: `${c.title} — ข้อใดคือหลักฐานที่ไม่เกี่ยวข้อง`,
        correctAnswer: redHerring.text,
        correctOptionId: redHerring.id,
        explain: "หลักฐานนี้ไม่เกี่ยวข้องกับสาเหตุหรือทางแก้ของคดี",
        reportRef: c.reportRef,
      });
    }
    const bestCause = c.causes.find((cs) => cs.quality === "best");
    if (bestCause) {
      catalog.set(`${c.id}:cause`, {
        label: `${c.title} — สาเหตุที่แท้จริงของปัญหาคืออะไร`,
        correctAnswer: bestCause.text,
        correctOptionId: bestCause.id,
        explain: "สาเหตุนี้ตรงกับต้นตอของปัญหาที่รายงานระบุไว้",
        reportRef: c.reportRef,
      });
    }
    const bestSolution = c.solutions.find((s) => s.quality === "best");
    if (bestSolution) {
      catalog.set(`${c.id}:solution`, {
        label: `${c.title} — แนวทางแก้ปัญหาที่ดีที่สุดคืออะไร`,
        correctAnswer: bestSolution.text,
        correctOptionId: bestSolution.id,
        explain: bestSolution.feedback,
        reportRef: c.reportRef,
      });
    }
  }

  for (const d of DILEMMAS) {
    const bestPlan = d.plans.find((p) => p.quality === "best");
    if (bestPlan) {
      catalog.set(`${d.id}:plan`, {
        label: `${d.title} — แผนหลักที่ดีที่สุดคืออะไร`,
        correctAnswer: bestPlan.text,
        correctOptionId: bestPlan.id,
        explain: bestPlan.feedback,
        reportRef: d.reportRef,
      });
    }
    for (const sg of d.safeguards) {
      catalog.set(sg.id, {
        label: `${d.title} — "${sg.text}" ควรเลือกหรือไม่`,
        correctAnswer: sg.relevant ? "ควรเลือก (เป็นมาตรการที่เกี่ยวข้อง)" : "ไม่ควรเลือก (ไม่ใช่มาตรการที่เกี่ยวข้อง)",
        correctOptionId: sg.relevant ? "selected" : "not-selected",
        explain: sg.relevant ? "มาตรการนี้ช่วยลดความเสี่ยงของสถานการณ์นี้โดยตรง" : "มาตรการนี้ไม่ได้ช่วยแก้ปัญหาของสถานการณ์นี้",
        reportRef: d.reportRef,
      });
    }
  }

  for (const item of TF_ITEMS) {
    catalog.set(item.id, {
      label: item.statement,
      correctAnswer: item.answer ? "ถูก" : "ผิด",
      correctOptionId: String(item.answer),
      explain: item.explain,
      reportRef: item.reportRef,
    });
  }
  for (const card of SORT_CARDS) {
    catalog.set(card.id, {
      label: card.text,
      correctAnswer: BIN_LABEL_TH[card.bin] ?? card.bin,
      correctOptionId: card.bin,
      explain: `หมวดที่ถูกต้องคือ ${BIN_LABEL_TH[card.bin] ?? card.bin}`,
      reportRef: card.reportRef,
    });
  }
  for (const card of POSNEG_CARDS) {
    catalog.set(card.id, {
      label: card.text,
      correctAnswer: BIN_LABEL_TH[card.bin] ?? card.bin,
      correctOptionId: card.bin,
      explain: `เป็น ${BIN_LABEL_TH[card.bin] ?? card.bin} ของเทคโนโลยีต่อการพัฒนา`,
      reportRef: card.reportRef,
    });
  }
  for (const item of ODD_ITEMS) {
    catalog.set(item.id, {
      label: item.prompt,
      correctAnswer: item.options[item.oddIndex],
      correctOptionId: String(item.oddIndex),
      explain: item.explain,
      reportRef: item.reportRef,
    });
  }

  return catalog;
}

let cached: Map<string, ItemCatalogEntry> | null = null;

export function getItemCatalog(): Map<string, ItemCatalogEntry> {
  if (!cached) cached = buildCatalog();
  return cached;
}

export function lookupItem(itemId: string): ItemCatalogEntry | null {
  return getItemCatalog().get(itemId) ?? null;
}
