import { z } from "zod";

export const ReviewCategorySchema = z.enum([
  "deliverable",
  "feature",
  "constraint",
  "timeline",
  "budget",
  "responsibility",
  "content",
  "definition_of_done",
  "audience",
  "other",
]);

export const ReviewStatusSchema = z.enum(["Confirmed", "Unclear", "Missing"]);

export const ReviewItemSchema = z.object({
  id: z.string(),
  category: ReviewCategorySchema,
  status: ReviewStatusSchema,
  label: z.string(),
  detail: z.string(),
  source_quote: z.string().nullable(),
  missing_decision: z.string().nullable(),
});

export const DraftBriefSchema = z.object({
  project_goal: z.string(),
  deliverables_summary: z.string(),
  key_features: z.string(),
  content_ownership: z.string(),
  timeline_deadline: z.string(),
  budget_constraints: z.string(),
  definition_of_done: z.string(),
});

export const QuestionPrioritySchema = z.enum(["High", "Medium", "Low"]);

export const ClientQuestionSchema = z.object({
  id: z.string(),
  priority: QuestionPrioritySchema,
  topic: z.string(),
  question: z.string(),
  why_it_matters: z.string(),
});

export const BriefAnalysisSchema = z.object({
  summary_confirmed_only: z.string().nullable(),
  items: z.array(ReviewItemSchema),
  draft_brief: DraftBriefSchema,
  confirmed_deliverables: z.array(z.string()),
  client_questions: z.array(ClientQuestionSchema),
});

export type BriefAnalysis = z.infer<typeof BriefAnalysisSchema>;

const STRIP_KEYS = new Set([
  "$schema",
  "minLength",
  "maxLength",
  "minProperties",
  "maxProperties",
]);

function normalizeSchemaNode(node: unknown): unknown {
  if (Array.isArray(node)) {
    return node.map(normalizeSchemaNode);
  }
  if (node === null || typeof node !== "object") {
    return node;
  }

  const record = { ...(node as Record<string, unknown>) };

  for (const key of STRIP_KEYS) {
    delete record[key];
  }

  if (record.properties && typeof record.properties === "object") {
    const props = record.properties as Record<string, unknown>;
    const normalizedProps: Record<string, unknown> = {};
    for (const [propKey, propVal] of Object.entries(props)) {
      normalizedProps[propKey] = normalizeSchemaNode(propVal);
    }
    record.properties = normalizedProps;
    record.additionalProperties = false;
    record.required = Object.keys(normalizedProps);
  } else if (record.type === "object") {
    record.additionalProperties = false;
    record.required = Array.isArray(record.required) ? record.required : [];
  }

  if (record.items !== undefined) {
    record.items = normalizeSchemaNode(record.items);
  }

  for (const unionKey of ["anyOf", "oneOf", "allOf"] as const) {
    if (Array.isArray(record[unionKey])) {
      record[unionKey] = (record[unionKey] as unknown[]).map(
        normalizeSchemaNode
      );
    }
  }

  for (const defsKey of ["$defs", "definitions"] as const) {
    if (record[defsKey] && typeof record[defsKey] === "object") {
      const defs = record[defsKey] as Record<string, unknown>;
      const normalizedDefs: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(defs)) {
        normalizedDefs[k] = normalizeSchemaNode(v);
      }
      record[defsKey] = normalizedDefs;
    }
  }

  return record;
}

/**
 * Converts a Zod v4 schema into a strict JSON Schema compatible with both
 * Gemini's constrained decoder and Groq's `strict: true` json_schema mode.
 */
export function buildStrictJsonSchema(
  zodSchema: z.ZodType
): Record<string, unknown> {
  const raw = z.toJSONSchema(zodSchema);
  return normalizeSchemaNode(raw) as Record<string, unknown>;
}
