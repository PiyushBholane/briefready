import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { buildUserPrompt, SYSTEM_INSTRUCTION } from "./prompt";
import {
  BriefAnalysisSchema,
  buildStrictJsonSchema,
  type BriefAnalysis,
} from "./schema";

const GEMINI_TIMEOUT_MS = 15_000;
const GROQ_TIMEOUT_MS = 20_000;

export class ProviderError extends Error {
  status: number;
  retryAfterSeconds?: number;
  code?: string;
  errorType?: string;

  constructor(
    message: string,
    status = 502,
    retryAfterSeconds?: number,
    code?: string,
    errorType?: string
  ) {
    super(message);
    this.name = "ProviderError";
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
    this.code = code;
    this.errorType = errorType;
  }
}

export interface ProviderCallResult {
  analysis: BriefAnalysis;
  provider: "gemini" | "groq";
  model: string;
  fallbackUsed: boolean;
}

function getHttpStatusFromError(err: unknown): number | undefined {
  if (!err || typeof err !== "object") return undefined;
  const record = err as Record<string, unknown>;
  if (typeof record.status === "number") return record.status;
  if (typeof record.statusCode === "number") return record.statusCode;
  if (typeof record.code === "number") return record.code;
  if (record.message && typeof record.message === "string") {
    const match = record.message.match(/\b(429|500|502|503|504)\b/);
    if (match) return Number(match[1]);
  }
  return undefined;
}

function shouldFallbackToGroq(err: unknown): boolean {
  if (err instanceof Error && err.name === "AbortError") return true;
  const status = getHttpStatusFromError(err);
  if (status === 429 || (status !== undefined && status >= 500)) return true;
  // Also fall back if Gemini returned malformed JSON or failed schema validation
  if (err instanceof SyntaxError) return true;
  if (err instanceof Error && err.name === "ZodError") return true;
  return true;
}

async function callGemini(
  sanitizedRequest: string,
  strictSchema: Record<string, unknown>,
  apiKey: string
): Promise<{ analysis: BriefAnalysis; model: string }> {
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const ai = new GoogleGenAI({ apiKey });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const response = await ai.models.generateContent({
      model,
      contents: buildUserPrompt(sanitizedRequest),
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseJsonSchema: strictSchema,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
        abortSignal: controller.signal,
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      throw new ProviderError("Gemini returned an empty response.", 502);
    }

    const parsed = JSON.parse(rawText);
    const analysis = BriefAnalysisSchema.parse(parsed);
    return { analysis, model };
  } finally {
    clearTimeout(timeout);
  }
}

async function callGroq(
  sanitizedRequest: string,
  strictSchema: Record<string, unknown>,
  apiKey: string
): Promise<{ analysis: BriefAnalysis; model: string }> {
  const model = process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b";
  const start = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GROQ_TIMEOUT_MS);

  try {
    const res = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: SYSTEM_INSTRUCTION },
            { role: "user", content: buildUserPrompt(sanitizedRequest) },
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "briefready_analysis",
              strict: true,
              schema: strictSchema,
            },
          },
          temperature: 0.1,
        }),
        signal: controller.signal,
      }
    );

    if (!res.ok) {
      const retryHeader = res.headers.get("retry-after");
      const retryAfterSeconds = retryHeader ? Number(retryHeader) : undefined;
      let errCode: string | undefined;
      let errType: string | undefined;
      let errMessage: string | undefined;
      try {
        const errJson = (await res.json()) as {
          error?: { code?: string; type?: string; message?: string };
        };
        errCode = errJson?.error?.code;
        errType = errJson?.error?.type;
        errMessage = errJson?.error?.message;
      } catch {
        // Ignore non-JSON error body
      }

      if (res.status === 429) {
        throw new ProviderError(
          "Free-tier AI rate limit reached. Please wait a few seconds and try again.",
          429,
          Number.isFinite(retryAfterSeconds) ? retryAfterSeconds : 15,
          errCode,
          errType
        );
      }
      const detail = errCode ? ` (${errCode}${errMessage ? `: ${errMessage}` : ""})` : "";
      throw new ProviderError(
        `Fallback AI provider returned status ${res.status}${detail}. Please try again.`,
        res.status >= 500 ? 503 : 502,
        undefined,
        errCode,
        errType
      );
    }

    const payload = (await res.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const content = payload.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new ProviderError("Groq returned an empty response.", 502);
    }

    const parsed = JSON.parse(content);
    const analysis = BriefAnalysisSchema.parse(parsed);
    return { analysis, model };
  } catch (err) {
    const elapsedMs = Date.now() - start;
    const status =
      err instanceof ProviderError ? err.status : getHttpStatusFromError(err);
    const name = err instanceof Error ? err.name : typeof err;
    const code = err instanceof ProviderError ? err.code : undefined;
    const type = err instanceof ProviderError ? err.errorType : undefined;
    const message = err instanceof Error ? err.message : String(err);
    console.error("[BriefReady] Groq failed:", {
      elapsedMs,
      model,
      status,
      name,
      code,
      type,
      message,
    });

    if (err instanceof ProviderError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new ProviderError(
        "AI analysis timed out. Please try again in a moment.",
        504
      );
    }
    throw new ProviderError(
      "Could not parse structured response from fallback AI provider.",
      502
    );
  } finally {
    clearTimeout(timeout);
  }
}

export async function analyzeWithFallback(
  sanitizedRequest: string
): Promise<ProviderCallResult> {
  const strictSchema = buildStrictJsonSchema(BriefAnalysisSchema);
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const groqKey = process.env.GROQ_API_KEY?.trim();

  if (!geminiKey && !groqKey) {
    throw new ProviderError(
      "No AI provider API key is configured on the server.",
      503
    );
  }

  if (geminiKey) {
    const geminiStart = Date.now();
    const geminiModel =
      process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
    try {
      const { analysis, model } = await callGemini(
        sanitizedRequest,
        strictSchema,
        geminiKey
      );
      return {
        analysis,
        provider: "gemini",
        model,
        fallbackUsed: false,
      };
    } catch (geminiErr) {
      const elapsedMs = Date.now() - geminiStart;
      const status = getHttpStatusFromError(geminiErr);
      const name = geminiErr instanceof Error ? geminiErr.name : typeof geminiErr;
      const message =
        geminiErr instanceof Error ? geminiErr.message : String(geminiErr);

      if (!groqKey || !shouldFallbackToGroq(geminiErr)) {
        if (status === 429) {
          throw new ProviderError(
            "Free-tier Gemini rate limit reached. Please wait a few seconds and try again.",
            429,
            15
          );
        }
        if (geminiErr instanceof Error && geminiErr.name === "AbortError") {
          throw new ProviderError(
            "AI analysis timed out. Please try again.",
            504
          );
        }
        throw new ProviderError(
          "Primary AI provider failed to analyze the request. Please try again.",
          502
        );
      }

      // Fall back to Groq
      console.error("[BriefReady] Gemini failed, falling back to Groq:", {
        elapsedMs,
        model: geminiModel,
        status,
        name,
        message,
      });

      const { analysis, model } = await callGroq(
        sanitizedRequest,
        strictSchema,
        groqKey
      );
      return {
        analysis,
        provider: "groq",
        model,
        fallbackUsed: true,
      };
    }
  }

  // GEMINI_API_KEY is unset; use Groq directly
  const { analysis, model } = await callGroq(
    sanitizedRequest,
    strictSchema,
    groqKey!
  );
  return {
    analysis,
    provider: "groq",
    model,
    fallbackUsed: true,
  };
}
