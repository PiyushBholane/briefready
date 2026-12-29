import type { z } from "zod";
import type {
  ClientQuestionSchema,
  DraftBriefSchema,
  QuestionPrioritySchema,
  ReviewCategorySchema,
  ReviewItemSchema,
  ReviewStatusSchema,
} from "./schema";

export type ReviewCategory = z.infer<typeof ReviewCategorySchema>;
export type ReviewStatus = z.infer<typeof ReviewStatusSchema>;
export type QuestionPriority = z.infer<typeof QuestionPrioritySchema>;
export type RawReviewItem = z.infer<typeof ReviewItemSchema>;
export type DraftBriefState = z.infer<typeof DraftBriefSchema>;
export type ClientQuestionItem = z.infer<typeof ClientQuestionSchema>;

export interface VerifiedReviewItem extends RawReviewItem {
  quoteVerified: boolean;
  verificationNote: string | null;
  matchedSourceQuote: string | null;
}

export interface DeliverableChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

export interface ProviderMeta {
  provider: "gemini" | "groq";
  model: string;
  fallbackUsed: boolean;
  verifiedQuotesCount: number;
  downgradedQuotesCount: number;
  vagueTermsDetected: string[];
}

export interface AnalysisResponse {
  summary_confirmed_only: string | null;
  items: VerifiedReviewItem[];
  draft_brief: DraftBriefState;
  confirmed_deliverables: string[];
  client_questions: ClientQuestionItem[];
  meta: ProviderMeta;
}

export interface SampleRequest {
  id: string;
  title: string;
  subtitle: string;
  text: string;
}
