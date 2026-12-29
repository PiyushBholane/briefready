import type { ReviewCategory, VerifiedReviewItem } from "./types";

interface VagueTermRule {
  term: string;
  pattern: RegExp;
  category: ReviewCategory;
  decision: string;
}

const VAGUE_TERM_RULES: VagueTermRule[] = [
  {
    term: "as soon as possible",
    pattern: /\bas\s+soon\s+as\s+possible\b/gi,
    category: "timeline",
    decision: "Confirm an exact target launch date or milestone schedule.",
  },
  {
    term: "let users pay",
    pattern: /\blet\s+users\s+pay\b/gi,
    category: "feature",
    decision:
      "Confirm payment model (one-time vs. subscription), provider (e.g., Stripe, Razorpay, PayPal), currency, and refund/receipt requirements.",
  },
  {
    term: "something like",
    pattern: /\bsomething\s+like\b/gi,
    category: "other",
    decision:
      "Confirm concrete reference examples and exact features required rather than rough comparisons.",
  },
  {
    term: "and more",
    pattern: /\band\s+more\b/gi,
    category: "deliverable",
    decision:
      "List every specific page, feature, or deliverable in scope so nothing is left open-ended.",
  },
  {
    term: "user-friendly",
    pattern: /\buser[- ]friendly\b/gi,
    category: "feature",
    decision:
      "Define specific UX, accessibility, or user-flow expectations.",
  },
  {
    term: "modern",
    pattern: /\bmodern\b/gi,
    category: "other",
    decision:
      "Clarify visual style references, brand guidelines, or 2–3 reference sites.",
  },
  {
    term: "simple",
    pattern: /\bsimple\b/gi,
    category: "other",
    decision:
      "Clarify exact page count, feature list, and what is explicitly out of scope.",
  },
  {
    term: "clean",
    pattern: /\bclean\b/gi,
    category: "other",
    decision:
      "Confirm layout preferences, brand colors, and visual references.",
  },
  {
    term: "nice",
    pattern: /\bnice\b/gi,
    category: "other",
    decision: "Clarify concrete design expectations and reference examples.",
  },
  {
    term: "professional",
    pattern: /\bprofessional\b/gi,
    category: "other",
    decision:
      "Confirm brand assets, tone of voice, and design benchmarks.",
  },
  {
    term: "sleek",
    pattern: /\bsleek\b/gi,
    category: "other",
    decision: "Clarify visual style references and animation/layout expectations.",
  },
  {
    term: "minimal",
    pattern: /\bminimal\b/gi,
    category: "other",
    decision: "Confirm exact sections/pages to include vs. omit.",
  },
  {
    term: "quickly",
    pattern: /\bquickly\b/gi,
    category: "timeline",
    decision: "Confirm a specific calendar deadline or launch window.",
  },
  {
    term: "fast",
    pattern: /\bfast\b/gi,
    category: "timeline",
    decision:
      "Clarify whether this refers to delivery timeline (exact date) or site performance targets.",
  },
  {
    term: "asap",
    pattern: /\basap\b/gi,
    category: "timeline",
    decision: "Confirm the exact target launch date and review turnaround times.",
  },
  {
    term: "soonish",
    pattern: /\bsoonish\b/gi,
    category: "timeline",
    decision: "Confirm a specific calendar deadline.",
  },
  {
    term: "soon",
    pattern: /\bsoon\b/gi,
    category: "timeline",
    decision: "Confirm a specific target launch date.",
  },
  {
    term: "easy",
    pattern: /\beasy\b/gi,
    category: "feature",
    decision:
      "Clarify which user or admin workflows must be supported and how.",
  },
  {
    term: "intuitive",
    pattern: /\bintuitive\b/gi,
    category: "feature",
    decision: "Define key user journeys and any usability benchmarks.",
  },
  {
    term: "good",
    pattern: /\bgood\b/gi,
    category: "other",
    decision: "Define measurable acceptance criteria for quality.",
  },
  {
    term: "best",
    pattern: /\bbest\b/gi,
    category: "other",
    decision: "Clarify priority criteria (speed, cost, conversion, etc.).",
  },
  {
    term: "affordable",
    pattern: /\baffordable\b/gi,
    category: "budget",
    decision: "Confirm an explicit budget range or ceiling.",
  },
  {
    term: "cheap",
    pattern: /\bcheap\b/gi,
    category: "budget",
    decision: "Confirm an explicit budget range and scope trade-offs.",
  },
  {
    term: "reasonable",
    pattern: /\breasonable\b/gi,
    category: "budget",
    decision: "Confirm specific budget or timeline numbers.",
  },
  {
    term: "flexible",
    pattern: /\bflexible\b/gi,
    category: "constraint",
    decision:
      "Clarify what is flexible (timeline, scope, or budget) and what is fixed.",
  },
  {
    term: "scalable",
    pattern: /\bscalable\b/gi,
    category: "constraint",
    decision:
      "Clarify expected traffic/user volume and future growth requirements.",
  },
  {
    term: "robust",
    pattern: /\brobust\b/gi,
    category: "constraint",
    decision:
      "Clarify reliability, error-handling, or uptime requirements.",
  },
  {
    term: "standard",
    pattern: /\bstandard\b/gi,
    category: "deliverable",
    decision: "Confirm which specific features or pages are assumed.",
  },
  {
    term: "basic",
    pattern: /\bbasic\b/gi,
    category: "deliverable",
    decision: "Confirm the exact minimum feature set required for launch.",
  },
  {
    term: "etc",
    pattern: /\betc\.?(?=\s|$|[,;.)\]])/gi,
    category: "deliverable",
    decision:
      "Replace open-ended 'etc.' with an explicit, complete list of items in scope.",
  },
  {
    term: "maybe",
    pattern: /\bmaybe\b/gi,
    category: "constraint",
    decision:
      "Confirm whether this item is required for v1 or deferred to a later phase.",
  },
  {
    term: "probably",
    pattern: /\bprobably\b/gi,
    category: "constraint",
    decision: "Confirm whether this requirement is definitely in scope.",
  },
  {
    term: "roughly",
    pattern: /\broughly\b/gi,
    category: "constraint",
    decision: "Confirm exact numbers, scope boundaries, or dates.",
  },
];

export interface DetectedVagueTerm {
  term: string;
  matchedSlice: string;
  index: number;
  category: ReviewCategory;
  decision: string;
}

export function scanVagueTerms(originalText: string): DetectedVagueTerm[] {
  if (!originalText || originalText.trim().length === 0) {
    return [];
  }

  const found: DetectedVagueTerm[] = [];
  const occupiedRanges: Array<[number, number]> = [];

  for (const rule of VAGUE_TERM_RULES) {
    const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(originalText)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const overlaps = occupiedRanges.some(
        ([s, e]) => start < e && end > s
      );
      if (!overlaps) {
        occupiedRanges.push([start, end]);
        found.push({
          term: rule.term,
          matchedSlice: match[0],
          index: start,
          category: rule.category,
          decision: rule.decision,
        });
      }
    }
  }

  return found.sort((a, b) => a.index - b.index);
}

function containsVagueTerm(text: string | null, detected: DetectedVagueTerm): boolean {
  if (!text) return false;
  const regex = new RegExp(
    `\\b${detected.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
    "i"
  );
  return (
    text.toLowerCase().includes(detected.matchedSlice.toLowerCase()) ||
    regex.test(text)
  );
}

export interface VagueTermMergeResult {
  items: VerifiedReviewItem[];
  vagueTermsDetected: string[];
  downgradedByVagueTerms: VerifiedReviewItem[];
}

/**
 * 1. Downgrades any `Confirmed` item whose quote/detail relies on a vague term.
 * 2. Appends `Unclear` cards for any detected vague term not already flagged.
 */
export function applyVagueTermGuard(
  originalText: string,
  items: VerifiedReviewItem[]
): VagueTermMergeResult {
  const detected = scanVagueTerms(originalText);
  const vagueTermsDetected = Array.from(
    new Set(detected.map((d) => d.term))
  );

  if (detected.length === 0) {
    return {
      items,
      vagueTermsDetected: [],
      downgradedByVagueTerms: [],
    };
  }

  const downgradedByVagueTerms: VerifiedReviewItem[] = [];

  // Step 1: Flag/downgrade Confirmed items that rely on vague phrasing
  const updatedItems: VerifiedReviewItem[] = items.map((item) => {
    if (item.status !== "Confirmed") {
      return item;
    }

    const matchingVague = detected.find(
      (d) =>
        containsVagueTerm(item.source_quote, d) ||
        containsVagueTerm(item.label, d)
    );

    if (!matchingVague) {
      return item;
    }

    const downgraded: VerifiedReviewItem = {
      ...item,
      status: "Unclear",
      missing_decision: item.missing_decision ?? matchingVague.decision,
      verificationNote:
        item.verificationNote ??
        `Flagged vague phrasing ("${matchingVague.matchedSlice}") — needs client clarification before confirming.`,
    };
    downgradedByVagueTerms.push(downgraded);
    return downgraded;
  });

  // Step 2: Surface any detected vague term not already covered by an Unclear item
  const existingUnclear = updatedItems.filter(
    (item) => item.status === "Unclear"
  );

  const seenTerms = new Set<string>();
  const appendedUnclear: VerifiedReviewItem[] = [];

  for (const d of detected) {
    if (seenTerms.has(d.term)) continue;
    seenTerms.add(d.term);

    const alreadyFlagged = existingUnclear.some(
      (item) =>
        containsVagueTerm(item.source_quote, d) ||
        containsVagueTerm(item.label, d) ||
        containsVagueTerm(item.detail, d)
    );

    if (!alreadyFlagged) {
      appendedUnclear.push({
        id: `vague-${d.term.replace(/\s+/g, "-")}-${d.index}`,
        category: d.category,
        status: "Unclear",
        label: `Ambiguous term: "${d.matchedSlice}"`,
        detail: `The request uses the subjective/vague phrase "${d.matchedSlice}" without concrete criteria.`,
        source_quote: d.matchedSlice,
        matchedSourceQuote: d.matchedSlice,
        quoteVerified: true,
        verificationNote: null,
        missing_decision: d.decision,
      });
    }
  }

  return {
    items: [...updatedItems, ...appendedUnclear],
    vagueTermsDetected,
    downgradedByVagueTerms,
  };
}
