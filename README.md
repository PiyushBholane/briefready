# BriefReady

Turn one raw, messy client message into an evidence-grounded project brief, deliverables checklist, and client question list.

- **Live Demo:** https://briefready-one-zeta.vercel.app
- **Repository:** https://github.com/PiyushBholane/briefready
- **Testing & Verification Log:** [TESTING.md](./TESTING.md)
- **Hackathon Entry:** `Piyush's Build` (Piyush Rajesh Bholane) — We Code Coders *Code of Duty* (Round 2 MVP)

---

## What It Does

Paste a client WhatsApp message, email, or rough brief (up to 5,000 characters), or load one of the built-in samples, and BriefReady separates what is actually settled from what still needs confirmation:

- **Review Items (`Confirmed` / `Unclear` / `Missing`):** Groups extracted points with a `source_quote` tied back to the pasted request and a manual **Override** dropdown so you stay in control.
- **Sticky Original Request (Verbatim):** Keeps the read-only client message pinned alongside the review panel on desktop while scrolling.
- **Draft Brief & Checklist:** Tracks confirmed deliverables, leaves unstated details such as budget marked `To be confirmed`, and supports inline review editing.
- **Client Questions:** Lists concrete follow-up questions to resolve unclear wording and missing decisions.
- **One-Click Exports:** Copies formatted outputs for **Client Questions**, **Deliverables Checklist**, **Draft Brief**, and **Full Package (MD)**.
- **Stateless by Design:** No database and no stored client requests.

### Built-In Samples
- **Minimal vague:** `"Build a modern website quickly"`
- **Hearth & Crumb (`whatsapp-bakery`):** Mixed WhatsApp message with clear page requests alongside subjective phrasing
- **Ambiguous B2B SaaS:** Wholesale portal request containing multiple vague scope, timeline, and budget terms

---

## Verification & Safety Safeguards

Instead of trusting raw model output, `src/lib/verify.ts` and `src/app/api/analyze/route.ts` apply deterministic post-processing checks:

1. **Strict JSON Schema Enforcement (`buildStrictJsonSchema`):** Structured output schema validated for Gemini and Groq constraints.
2. **Verbatim Quote Verification (`verifyQuoteInText` & `verifyAnalysis`):** Matches quotes against the exact source text (including smart-quote/whitespace normalization), downgrades unverified claims, and scrubs hallucinated details from the settled brief.
3. **Vague-Term Guard (`scanVagueTerms` & `applyVagueTermGuard`):** Detects subjective or open-ended words (such as `modern`, `quickly`, `clean`, `professional`, `soon`, `reasonable`, `simple`, `scalable`, `affordable`, `asap`, `etc`, `probably`, `maybe`) and prevents them from staying `Confirmed`.
4. **Sentence-Scoped Prompt-Injection Guard:** Flags instruction-like override phrases (such as attempting to mark an unconfirmed budget as `Confirmed`) inside the offending sentence without discarding valid deliverables stated in separate sentences.
5. **Input Validation:** Rejects empty requests and inputs over `5,000` characters with clean HTTP `400` JSON errors before invoking any AI provider.
6. **Automatic Provider Failover:** Runs Google `gemini-3.5-flash-lite` as primary and automatically falls back to Groq `openai/gpt-oss-120b` on timeouts or failures. The status bar dynamically reflects whichever provider ran (`Gemini primary` vs `Groq fallback`).

---

## Key Technical Decisions

- **Switched Primary Model (`gemini-3.8-flash` → `gemini-3.5-flash-lite`):** During testing, `gemini-3.8-flash` timed out (`20s` app `AbortError` and `35.3s` direct REST ping), while `/v1beta/models` stayed reachable in `0.58s`–`1.04s`. Direct benchmarking showed `gemini-3.5-flash-lite` replying in `2447 ms` vs `5119 ms` (`gemini-4-hydrogen`) and `11545 ms` (`gemini-3.1-flash-lite`), making `gemini-3.5-flash-lite` the fastest fit for structured JSON extraction.
- **Dual-Provider Resilience:** Keeping Groq `openai/gpt-oss-120b` as an automatic fallback keeps the app usable during occasional Gemini timeouts or slow responses.
- **Hardened Prompt-Injection Handling:** Early testing caught an injection prompt tricking the model into marking `₹50,000` as `Confirmed`. Fixes across `src/lib/prompt.ts` and `src/lib/verify.ts` downgrade and scrub injected claims, and follow-up sentence-level scoping fixed Check 6 in `scripts/verify-core.ts` so separate clean deliverable sentences stay intact.
- **Sticky Source Pane:** Made the left `Original Request (Verbatim)` panel sticky after testing showed it scrolled out of view on longer reviews.

---

## Tech Stack & Key Files

- **Framework:** Next.js `16.5.3` (Turbopack), TypeScript
- **AI Providers:** Primary `gemini-3.5-flash-lite` (`@google/genai`), Fallback `openai/gpt-oss-120b` (Groq)
- **Hosting:** Vercel Hobby (`Piyush's Build`)

```text
src/app/page.tsx                       # Main workspace UI & client workflow
src/app/api/analyze/route.ts           # Request validation, analysis pipeline, error handling
src/components/VerificationMetaBar.tsx # Verified quote count, vague terms, dynamic provider badge
src/lib/providers.ts                   # Gemini primary + Groq fallback calls and timeouts
src/lib/prompt.ts                      # Structured analysis prompt & injection boundaries
src/lib/verify.ts                      # Quote matching, vague-term guard, sentence-scoped injection guard
scripts/verify-core.ts                 # 6-check deterministic verification script
TESTING.md                             # Automated, latency, E2E, deployment & peer testing log
```

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create `.env.local` in the project root** (never commit this file):
   ```env
   GEMINI_API_KEY=your_gemini_api_key
   GEMINI_MODEL=gemini-3.5-flash-lite
   GROQ_API_KEY=your_groq_api_key
   GROQ_MODEL=openai/gpt-oss-120b
   ```

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

4. **Run checks & build:**
   ```bash
   npx tsx scripts/verify-core.ts
   npm run lint
   npx tsc --noEmit
   npm run build
   ```

---

## Deployment (Vercel Hobby)

BriefReady is deployed at **https://briefready-one-zeta.vercel.app** via GitHub integration (`PiyushBholane/briefready`, branch `main`).

Configured environment variables (**Production and Preview** — values kept strictly in Vercel):
- `GEMINI_API_KEY`
- `GEMINI_MODEL` (`gemini-3.5-flash-lite`)
- `GROQ_API_KEY`
- `GROQ_MODEL` (`openai/gpt-oss-120b`)

---

## Testing Summary

Full test outputs, timings, and verification logs are recorded in **[TESTING.md](./TESTING.md)**:

- **Core verification script (`scripts/verify-core.ts`):** `6/6` checks passing after fixing Check 6 sentence-level scoping.
- **Static checks:** `npm run lint` and `npx tsc --noEmit` exited with code `0`; local `npm run build` and Vercel Hobby deploy (`31s`) both passed.
- **Live local API tests:** Passed minimal vague (`Test 1`), Hearth & Crumb (`Test 2a`), Ambiguous B2B SaaS re-test (`Test 2b`), prompt injection (`Test 4a`), and empty/over-`5,000`-char validation (`Test 4b`).

---

## Known Limitations

- **Intermittent provider latency:** `gemini-3.5-flash-lite` can occasionally hit the `15s` timeout, triggering the Groq fallback.
- **Groq fallback edge case on B2B SaaS:** An earlier `Test 2b` run that fell back to Groq returned an upstream HTTP `400` (surfaced cleanly as HTTP `502`). The re-test passed directly on `gemini-3.5-flash-lite`, so that fallback path has not yet been re-triggered on `Test 2b`.
- **No persistence or accounts:** Analyses live only in the current browser session; refreshing or clicking `New Request / Clear` discards them.
- **Pending manual checks:** Interactive UI click-through (`Test 3`), live Incognito desktop/phone smoke tests, Vercel Logs review, and peer feedback remain marked `Pending` in `TESTING.md` until executed.

---
## Round 3 Roadmap (Planned Improvements)

Three substantive product improvements planned beyond the Round 2 MVP:

1. **Interactive Quote-Highlight Sync:** Link each review item directly to its matched phrase in the pinned `Original Request (Verbatim)` panel so selecting an item highlights and jumps to the exact source quote (and vice versa).
2. **Interactive Client Reply Re-Check:** Let users paste a client's answers to the generated follow-up questions to re-verify the request and automatically promote resolved `Missing` and `Unclear` items to `Confirmed`.
3. **Clean Print & PDF Export:** Add print-friendly formatting and PDF export for finalized project briefs, deliverables checklists, and client questions so they can be shared cleanly outside the app.

## Tools & AI Disclosure

- **Development assistance:** Built using **Google Antigravity** alongside manual testing, latency diagnosis, and verification fixes.
- **Runtime AI models:** Uses Google **`gemini-3.5-flash-lite`** (`@google/genai`) as the primary extraction model and Groq **`openai/gpt-oss-120b`** as the automatic fallback.
