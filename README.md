# BriefReady

**BriefReady** is a zero-integration, browser-based project intake workspace for freelancers, small agencies, and clients. Paste **one raw project request** (WhatsApp message, email, or note) and get an **editable, quote-verified draft project brief**, a **confirmed-only deliverables checklist**, and **prioritized client clarification questions**—without silently inventing assumptions.

- **Live Demo:** _Deployed on Vercel Hobby (URL placeholder)_

---

## Architecture

```
+-------------------------------------------------------------------+
|                        Browser (Next.js UI)                       |
|  - In-memory React state only (no DB, no localStorage)            |
|  - Side-by-side Verbatim Original vs. Editable Review & Brief     |
|  - 4 One-click Copy Exports (Questions / Checklist / Brief / MD)  |
+---------------------------------+---------------------------------+
                                  | POST /api/analyze (<= 5,000 chars)
                                  v
+-------------------------------------------------------------------+
|                   Next.js Route Handler (nodejs)                  |
|  1. Input validation, control-char sanitization & 2s IP throttle  |
|  2. Prompt-injection delimiter (<CLIENT_REQUEST>...</CLIENT_REQ>) |
|  3. Primary: Gemini (@google/genai, gemini-3.5-flash-lite, LOW)   |
|     Fallback: Groq (openai/gpt-oss-120b, strict json_schema)      |
|  4. Zod v4 runtime parse (BriefAnalysisSchema)                    |
|  5. Deterministic verify.ts (quote check + downgrade + scrub)     |
|  6. Deterministic vague-terms.ts (flag & merge Unclear items)     |
+-------------------------------------------------------------------+
```

---

## Key Technical Decisions

1. **Zod v4 Native `z.toJSONSchema()` + `buildStrictJsonSchema()`:** Single source of truth for TypeScript types, runtime validation (`BriefAnalysisSchema.parse`), and constrained decoding. Strips keywords unsupported by Gemini (`$schema`, `minLength`, `maxLength`, `minProperties`, `maxProperties`) and enforces `additionalProperties: false` + full `required` arrays for Groq `strict: true` mode.
2. **Deterministic Anti-Hallucination Layer (`verify.ts` + `vague-terms.ts`):** Never trusts the LLM blindly. Every `Confirmed` or `Unclear` `source_quote` is verified in TypeScript against the pasted text (whitespace-collapsed, smart-quote-normalized, case-insensitive). Unverified `Confirmed` items and vague phrases (`modern`, `quickly`, `ASAP`, `let users pay`, etc.) are automatically downgraded to `Unclear` and scrubbed from settled brief fields (`"To be confirmed"`) and the deliverables checklist.
3. **Dual Free-Tier AI Fallback (`providers.ts`):** Uses Gemini (`gemini-3.5-flash-lite` with `thinkingLevel: "LOW"`, 15s timeout — switched from `gemini-3.8-flash` after direct testing showed `gemini-3.8-flash` timing out while `gemini-3.5-flash-lite` replied in ~2.4s) as primary and automatically falls back to Groq (`openai/gpt-oss-120b`, 20s timeout) on `429`, `5xx`, timeout, or missing `GEMINI_API_KEY`.

---

## Stack & APIs

- **Framework:** Next.js 16 (App Router, TypeScript strict mode, Tailwind CSS v4)
- **Validation:** Zod v4 (`zod`)
- **Icons:** `lucide-react`
- **AI APIs:** `@google/genai` (Google AI Studio free tier) + Groq Chat Completions API (free tier)
- **Hosting:** Vercel Hobby (zero database)

---

## How to Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and add at least one API key:
   ```bash
   cp .env.example .env.local
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

---

## Testing Summary

Run the verification suite:
```bash
npm run lint
npx tsc --noEmit
npm run build
npx tsx scripts/verify-core.ts
```

`scripts/verify-core.ts` verifies:
- Strict JSON schema normalization (`buildStrictJsonSchema`).
- Exact, smart-quote/whitespace-normalized, and unverified quote checks (`verifyQuoteInText`).
- Downgrading unverified `Confirmed` items to `Unclear` and scrubbing settled brief/deliverables (`verifyAnalysis`).
- Vague-term scanning, false-positive prevention, and downgrading vague `Confirmed` items (`scanVagueTerms`, `applyVagueTermGuard`).
- All 4 plain-text/Markdown export formatters (`format-export.ts`).

---

## Planned Round 3 Improvements

1. **Interactive Quote-Highlight Sync:** Clicking any review card highlights and scrolls to its exact `source_quote` inside the original request panel.
2. **Client Reply Re-Check:** Paste a client's follow-up reply to re-evaluate `Unclear` and `Missing` items into `Confirmed` updates.
3. **Clean Print / PDF Export:** Dedicated `@media print` styling for sharing a clean, client-ready brief PDF.

---

## Privacy & Limitations

- **Zero-Database Privacy:** All request text and edited brief state live strictly in browser React state (`useState`) for the current session—nothing is saved to a database or `localStorage`.
- **Free-Tier AI Notice:** Requests are sent to free-tier AI APIs (Google Gemini / Groq) for analysis; avoid pasting confidential client secrets or personal data.
- **In-Memory Rate Limiting:** The 2-second per-IP throttle in `/api/analyze` is in-memory per warm serverless instance, paired with a client-side cooldown lock.

---

## Tools & AI Disclosure

- **Development Environment:** Built and iterated using **Google Antigravity** under human direction.
- **Runtime AI & Hosting:** Google Gemini API (AI Studio free tier), Groq free tier, and Vercel Hobby.
