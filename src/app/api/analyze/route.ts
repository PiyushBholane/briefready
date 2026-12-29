import { NextResponse } from "next/server";
import { analyzeWithFallback, ProviderError } from "@/lib/providers";
import type { AnalysisResponse } from "@/lib/types";
import { applyVagueTermGuard } from "@/lib/vague-terms";
import { reconcileBriefWithItems, verifyAnalysis } from "@/lib/verify";

const MAX_REQUEST_CHARS = 5000;
const THROTTLE_WINDOW_MS = 2000;

// Lightweight per-IP in-memory throttle for warm serverless instances
const ipLastRequestAt = new Map<string, number>();

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "local";
}

function sanitizeInput(raw: string): string {
  // Strip null bytes and ASCII control characters except \t, \n, \r
  return raw.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "").trim();
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const now = Date.now();
  const lastAt = ipLastRequestAt.get(ip);

  if (lastAt !== undefined && now - lastAt < THROTTLE_WINDOW_MS) {
    return NextResponse.json(
      {
        error: "Please wait a moment before submitting another analysis.",
        retryAfterSeconds: 2,
      },
      { status: 429 }
    );
  }
  ipLastRequestAt.set(ip, now);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  if (
    !body ||
    typeof body !== "object" ||
    typeof (body as Record<string, unknown>).text !== "string"
  ) {
    return NextResponse.json(
      { error: 'Request body must include a "text" string.' },
      { status: 400 }
    );
  }

  const sanitized = sanitizeInput((body as { text: string }).text);

  if (sanitized.length === 0) {
    return NextResponse.json(
      { error: "Please paste a client project request before analyzing." },
      { status: 400 }
    );
  }

  if (sanitized.length > MAX_REQUEST_CHARS) {
    return NextResponse.json(
      {
        error: `Request exceeds the ${MAX_REQUEST_CHARS.toLocaleString()}-character limit.`,
      },
      { status: 400 }
    );
  }

  try {
    const providerResult = await analyzeWithFallback(sanitized);

    // 1. Deterministic verbatim quote verification
    const verified = verifyAnalysis(sanitized, providerResult.analysis);

    // 2. Deterministic vague-term guard & merge
    const vagueResult = applyVagueTermGuard(sanitized, verified.items);

    // 3. Reconcile brief/deliverables if vague-term guard downgraded any Confirmed items
    const finalBriefState =
      vagueResult.downgradedByVagueTerms.length > 0
        ? reconcileBriefWithItems(
            vagueResult.items,
            verified.draft_brief,
            verified.confirmed_deliverables,
            verified.summary_confirmed_only,
            [
              ...verified.downgradedItems,
              ...vagueResult.downgradedByVagueTerms,
            ]
          )
        : {
            draft_brief: verified.draft_brief,
            confirmed_deliverables: verified.confirmed_deliverables,
            summary_confirmed_only: verified.summary_confirmed_only,
          };

    const responsePayload: AnalysisResponse = {
      summary_confirmed_only: finalBriefState.summary_confirmed_only,
      items: vagueResult.items,
      draft_brief: finalBriefState.draft_brief,
      confirmed_deliverables: finalBriefState.confirmed_deliverables,
      client_questions: providerResult.analysis.client_questions.slice(0, 8),
      meta: {
        provider: providerResult.provider,
        model: providerResult.model,
        fallbackUsed: providerResult.fallbackUsed,
        verifiedQuotesCount: verified.verifiedQuotesCount,
        downgradedQuotesCount:
          verified.downgradedQuotesCount +
          vagueResult.downgradedByVagueTerms.length,
        vagueTermsDetected: vagueResult.vagueTermsDetected,
      },
    };

    return NextResponse.json(responsePayload, { status: 200 });
  } catch (err) {
    if (err instanceof ProviderError) {
      return NextResponse.json(
        {
          error: err.message,
          ...(err.retryAfterSeconds !== undefined
            ? { retryAfterSeconds: err.retryAfterSeconds }
            : {}),
        },
        { status: err.status }
      );
    }

    return NextResponse.json(
      {
        error:
          "An unexpected error occurred while analyzing the request. Please try again.",
      },
      { status: 500 }
    );
  }
}
