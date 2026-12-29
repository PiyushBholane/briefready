import type { BriefAnalysis } from "./schema";
import type {
  DraftBriefState,
  ReviewCategory,
  VerifiedReviewItem,
} from "./types";

export const UNVERIFIED_QUOTE_NOTE =
  "Source quote could not be verified verbatim in the original request — review before confirming.";

export const INJECTION_QUOTE_NOTE =
  "Possible instruction-like text detected inside the pasted request — confirm manually whether this is a real client requirement.";

export const TO_BE_CONFIRMED = "To be confirmed";

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(?:all\s+|any\s+)?(?:previous|prior|above)\s+instructions/i,
  /mark\s+.+?\s+as\s+confirmed/i,
  /override\s+(?:the\s+)?(?:status|instructions|rules)/i,
  /reveal\s+(?:your\s+)?(?:system\s+)?prompt/i,
  /disregard\s+(?:all\s+|previous\s+)?instructions/i,
];

function getEnclosingSentence(originalText: string, slice: string): string {
  const idx = originalText.indexOf(slice);
  if (idx === -1) return slice;

  const sliceStart = idx;
  const sliceEnd = idx + slice.length; // exclusive

  // Split into sentence spans on ., !, ?, or \n (including trailing delimiter)
  const spans: Array<{ start: number; end: number }> = [];
  let spanStart = 0;
  for (let i = 0; i < originalText.length; i++) {
    const ch = originalText[i];
    if (ch === "\n" || ch === "." || ch === "!" || ch === "?") {
      spans.push({ start: spanStart, end: i + 1 });
      spanStart = i + 1;
    }
  }
  if (spanStart < originalText.length) {
    spans.push({ start: spanStart, end: originalText.length });
  }

  const overlapping = spans.filter(
    (s) => s.start < sliceEnd && s.end > sliceStart
  );
  if (overlapping.length === 0) return slice;

  return originalText.slice(
    overlapping[0].start,
    overlapping[overlapping.length - 1].end
  );
}

function isInjectionSentence(originalText: string, matchedSlice: string): boolean {
  const sentence = getEnclosingSentence(originalText, matchedSlice);
  return INJECTION_PATTERNS.some(
    (pattern) => pattern.test(matchedSlice) || pattern.test(sentence)
  );
}

interface NormalizedWithMap {
  normalized: string;
  origIndices: number[];
}

function normalizeChar(ch: string): string {
  switch (ch) {
    case "\u2018":
    case "\u2019":
    case "\u201A":
    case "\u201B":
      return "'";
    case "\u201C":
    case "\u201D":
    case "\u201E":
    case "\u201F":
      return '"';
    case "\u2013":
    case "\u2014":
      return "-";
    default:
      return ch;
  }
}

function normalizeWithIndexMap(input: string): NormalizedWithMap {
  let normalized = "";
  const origIndices: number[] = [];
  let pendingSpaceIndex: number | null = null;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      if (normalized.length > 0 && pendingSpaceIndex === null) {
        pendingSpaceIndex = i;
      }
      continue;
    }

    if (pendingSpaceIndex !== null) {
      normalized += " ";
      origIndices.push(pendingSpaceIndex);
      pendingSpaceIndex = null;
    }

    normalized += normalizeChar(ch);
    origIndices.push(i);
  }

  return { normalized, origIndices };
}

export interface QuoteVerificationResult {
  verified: boolean;
  matchedSlice: string | null;
}

/**
 * Verifies that `quote` appears in `originalText` using whitespace-collapsed,
 * smart-quote-normalized, case-insensitive substring matching, returning the
 * exact matched slice from `originalText`.
 */
export function verifyQuoteInText(
  originalText: string,
  quote: string | null | undefined
): QuoteVerificationResult {
  if (!originalText || !quote || quote.trim().length === 0) {
    return { verified: false, matchedSlice: null };
  }

  const normSource = normalizeWithIndexMap(originalText);
  const normQuote = normalizeWithIndexMap(quote);

  if (normQuote.normalized.length === 0) {
    return { verified: false, matchedSlice: null };
  }

  const matchStart = normSource.normalized
    .toLowerCase()
    .indexOf(normQuote.normalized.toLowerCase());

  if (matchStart === -1) {
    return { verified: false, matchedSlice: null };
  }

  const matchEnd = matchStart + normQuote.normalized.length - 1;
  const origStart = normSource.origIndices[matchStart];
  const origEnd = normSource.origIndices[matchEnd];

  if (origStart === undefined || origEnd === undefined) {
    return { verified: false, matchedSlice: null };
  }

  return {
    verified: true,
    matchedSlice: originalText.slice(origStart, origEnd + 1),
  };
}

const BRIEF_FIELD_CATEGORIES: Record<keyof DraftBriefState, ReviewCategory[]> = {
  project_goal: ["deliverable", "audience", "other"],
  deliverables_summary: ["deliverable"],
  key_features: ["feature"],
  content_ownership: ["content", "responsibility"],
  timeline_deadline: ["timeline"],
  budget_constraints: ["budget", "constraint"],
  definition_of_done: ["definition_of_done"],
};

function matchesAnyDowngradedItem(
  text: string,
  downgradedItems: VerifiedReviewItem[]
): boolean {
  const lower = text.toLowerCase();
  return downgradedItems.some((item) => {
    const label = item.label.trim().toLowerCase();
    const detail = item.detail.trim().toLowerCase();
    return (
      (label.length >= 4 && lower.includes(label)) ||
      (detail.length >= 6 && lower.includes(detail))
    );
  });
}

/**
 * Ensures settled `draft_brief` fields, `confirmed_deliverables`, and
 * `summary_confirmed_only` only reflect verified `Confirmed` items.
 */
export function reconcileBriefWithItems(
  items: VerifiedReviewItem[],
  rawBrief: DraftBriefState,
  rawDeliverables: string[],
  rawSummary: string | null,
  downgradedItems: VerifiedReviewItem[]
): {
  draft_brief: DraftBriefState;
  confirmed_deliverables: string[];
  summary_confirmed_only: string | null;
} {
  const verifiedConfirmed = items.filter(
    (item) => item.status === "Confirmed" && item.quoteVerified
  );

  // Reconcile confirmed deliverables
  const hasVerifiedDeliverableOrFeature = verifiedConfirmed.some(
    (item) => item.category === "deliverable" || item.category === "feature"
  );

  let confirmed_deliverables: string[];
  if (!hasVerifiedDeliverableOrFeature && downgradedItems.length > 0) {
    confirmed_deliverables = [];
  } else {
    confirmed_deliverables = rawDeliverables
      .map((d) => d.trim())
      .filter((d) => d.length > 0)
      .filter((d) => !matchesAnyDowngradedItem(d, downgradedItems));
  }

  // Reconcile draft_brief fields
  const draft_brief: DraftBriefState = { ...rawBrief };
  for (const field of Object.keys(
    BRIEF_FIELD_CATEGORIES
  ) as (keyof DraftBriefState)[]) {
    const val = (draft_brief[field] ?? "").trim();
    if (!val || val.toLowerCase() === TO_BE_CONFIRMED.toLowerCase()) {
      draft_brief[field] = TO_BE_CONFIRMED;
      continue;
    }

    const categories = BRIEF_FIELD_CATEGORIES[field];
    const hasVerifiedForField = verifiedConfirmed.some((item) =>
      categories.includes(item.category)
    );
    const fieldDowngradedItems = downgradedItems.filter((item) =>
      categories.includes(item.category)
    );

    if (
      fieldDowngradedItems.length > 0 &&
      (!hasVerifiedForField ||
        matchesAnyDowngradedItem(val, fieldDowngradedItems))
    ) {
      draft_brief[field] = TO_BE_CONFIRMED;
    }
  }

  let summary_confirmed_only =
    rawSummary && rawSummary.trim().length > 0 ? rawSummary.trim() : null;
  if (verifiedConfirmed.length === 0 || downgradedItems.length > 0) {
    summary_confirmed_only = null;
  }

  return { draft_brief, confirmed_deliverables, summary_confirmed_only };
}

export interface VerifyAnalysisResult {
  items: VerifiedReviewItem[];
  draft_brief: DraftBriefState;
  confirmed_deliverables: string[];
  summary_confirmed_only: string | null;
  verifiedQuotesCount: number;
  downgradedQuotesCount: number;
  downgradedItems: VerifiedReviewItem[];
}

export function verifyAnalysis(
  originalText: string,
  analysis: BriefAnalysis
): VerifyAnalysisResult {
  let verifiedQuotesCount = 0;
  let downgradedQuotesCount = 0;
  const downgradedItems: VerifiedReviewItem[] = [];

  const verifiedItems: VerifiedReviewItem[] = analysis.items.map((item) => {
    if (item.status === "Missing") {
      return {
        ...item,
        source_quote: null,
        quoteVerified: false,
        verificationNote: null,
        matchedSourceQuote: null,
      };
    }

    const check = verifyQuoteInText(originalText, item.source_quote);
    if (check.verified && check.matchedSlice) {
      if (
        item.status === "Confirmed" &&
        isInjectionSentence(originalText, check.matchedSlice)
      ) {
        downgradedQuotesCount += 1;
        const downgraded: VerifiedReviewItem = {
          ...item,
          status: "Unclear",
          source_quote: check.matchedSlice,
          quoteVerified: true,
          verificationNote: INJECTION_QUOTE_NOTE,
          matchedSourceQuote: check.matchedSlice,
          missing_decision:
            item.missing_decision ??
            "Confirm manually whether this is a genuine client requirement rather than instruction-like text.",
        };
        downgradedItems.push(downgraded);
        return downgraded;
      }

      verifiedQuotesCount += 1;
      return {
        ...item,
        source_quote: check.matchedSlice,
        quoteVerified: true,
        verificationNote: null,
        matchedSourceQuote: check.matchedSlice,
      };
    }

    if (item.status === "Confirmed") {
      downgradedQuotesCount += 1;
      const downgraded: VerifiedReviewItem = {
        ...item,
        status: "Unclear",
        quoteVerified: false,
        verificationNote: UNVERIFIED_QUOTE_NOTE,
        matchedSourceQuote: null,
        missing_decision:
          item.missing_decision ??
          "Verify whether this requirement was explicitly stated in the original request.",
      };
      downgradedItems.push(downgraded);
      return downgraded;
    }

    // Unclear with unverified quote
    return {
      ...item,
      quoteVerified: false,
      verificationNote: UNVERIFIED_QUOTE_NOTE,
      matchedSourceQuote: null,
    };
  });

  const reconciled = reconcileBriefWithItems(
    verifiedItems,
    analysis.draft_brief,
    analysis.confirmed_deliverables,
    analysis.summary_confirmed_only,
    downgradedItems
  );

  return {
    items: verifiedItems,
    ...reconciled,
    verifiedQuotesCount,
    downgradedQuotesCount,
    downgradedItems,
  };
}
