import { z } from "zod";
import type { DetectiveAnswer, FutureAnswer, MissionId, PlannerAnswer, PuzzleAnswer, RushAnswer } from "../types/index.js";

/**
 * One source of truth for what a mission's answer payload must look like.
 * Both the client (when building the /api/progress request body) and the
 * server (api/progress.ts, validating that body) import this file, so a
 * shape change can never silently diverge between the two sides again.
 */

export const BUILDING_TYPE_VALUES = ["hospital", "school", "factory", "museum"] as const;

export const plannerAnswerSchema = z.object({
  builtTypes: z.array(z.enum(BUILDING_TYPE_VALUES)),
}) satisfies z.ZodType<PlannerAnswer>;

export const puzzleAnswerSchema = z.object({
  matches: z.record(
    z.string(),
    z.object({
      applicationId: z.string(),
      attempts: z.number().int().min(0),
      correct: z.boolean(),
    })
  ),
}) satisfies z.ZodType<PuzzleAnswer>;

export const detectiveAnswerSchema = z.object({
  irrelevantClueId: z.string().nullable(),
  causeId: z.string().nullable(),
  solutionId: z.string().nullable(),
}) satisfies z.ZodType<DetectiveAnswer>;

export const futureAnswerSchema = z.object({
  planId: z.string().nullable(),
  safeguardIds: z.array(z.string()),
}) satisfies z.ZodType<FutureAnswer>;

export const rushAnswerSchema = z.object({
  tf: z.record(z.string(), z.boolean().nullable()),
  sortBins: z.record(z.string(), z.enum(["career", "society", "culture"]).nullable()),
  posnegBins: z.record(z.string(), z.enum(["pos", "neg"]).nullable()),
  oddChoice: z.record(z.string(), z.number().int().nullable()),
}) satisfies z.ZodType<RushAnswer>;

export const ANSWER_SCHEMAS = {
  planner: plannerAnswerSchema,
  puzzle: puzzleAnswerSchema,
  detective: detectiveAnswerSchema,
  future: futureAnswerSchema,
  rush: rushAnswerSchema,
} satisfies Record<MissionId, z.ZodType>;

export interface AnswerValidationError {
  field: string;
  message: string;
}

/** Validates `answer` against the schema for `missionId`. Returns the first bad field on failure. */
export function validateAnswer(
  missionId: MissionId,
  answer: unknown
):
  | { ok: true; data: PlannerAnswer | PuzzleAnswer | DetectiveAnswer | FutureAnswer | RushAnswer }
  | { ok: false; error: AnswerValidationError } {
  const schema = ANSWER_SCHEMAS[missionId];
  const result = schema.safeParse(answer);
  if (result.success) return { ok: true, data: result.data };
  const issue = result.error.issues[0];
  return {
    ok: false,
    error: {
      field: issue.path.join(".") || "(root)",
      message: issue.message,
    },
  };
}
