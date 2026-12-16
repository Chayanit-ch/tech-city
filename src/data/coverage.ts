import type { Dim } from "../types/index.js";

/**
 * Maps each report section to the development dimension it belongs to, and
 * to which mission/items cover it — the source of truth pickRun.ts's
 * coverage-constrained selection builds from, and what the 1000-seed
 * property test in pickRun.test.ts checks the OUTPUT of pickRun against.
 *
 *  Section               Dimension  Covered by
 *  2.1.1–2.1.3, 2.2.1–2.2.4, 4.1   career   M1 needs (factory/upskill), M2 pairs, M3 automation case, Rush tf05–08, tf15–16, s01–05, o01–02, o04
 *  2.3.1–2.3.5, 4.2               society  M1 needs (hospital/wifi/airiot/cyber), M3 divide/news/hospital/PM2.5 cases, Rush tf01–02, tf09–10, s06–10, o03, o06–07
 *  2.4.1–2.4.5, 4.3               culture  M1 museum/creator, M2 VR/AR pairs, M4 soft-power & AI-art dilemmas, Rush tf03–04, tf11–12, tf17–18, s11–15, o08
 *  2.5.1–2.5.3, 4.4               ethics   M3 data-leak case, M4 AI-in-class/cameras dilemmas, Rush tf13–14, p/n cards, o05
 */

/** Only these 6 of the 10 CRISIS_CASES are part of the coverage-constrained M3 pool — the report explicitly works through these. */
export const CASE_DIM: Record<string, Dim> = {
  "factory-automation": "career",
  "digital-divide-school": "society",
  "fake-news-scam": "society",
  "remote-hospital": "society",
  "pm25-city": "society",
  "data-leak": "ethics",
};

/** Only these 4 of the 9 DILEMMAS are part of the coverage-constrained M4 pool. */
export const DILEMMA_DIM: Record<string, Dim> = {
  "soft-power": "culture",
  "ai-thai-art": "culture",
  "ai-classroom": "ethics",
  "smart-camera": "ethics",
};

/** Building type -> dimension, used to tag each M1 "need" (CityProblem) for per-question stats. */
export const BUILDING_DIM: Record<string, Dim> = {
  hospital: "society",
  school: "society",
  factory: "career",
  museum: "culture",
};

/** TechId -> dimension for M2 pairs: VR/AR are the report's culture application, every other tech is career. */
export function techDim(techId: string): Dim {
  return techId === "vr" || techId === "ar" ? "culture" : "career";
}

export const ALL_DIMS: Dim[] = ["career", "society", "culture", "ethics"];
