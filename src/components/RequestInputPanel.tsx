"use client";

import { ArrowRight, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { SAMPLE_REQUESTS } from "@/lib/samples";

const MAX_CHARS = 5000;

interface RequestInputPanelProps {
  text: string;
  onChangeText: (value: string) => void;
  onAnalyze: () => void;
  onClear: () => void;
  isLoading: boolean;
  error: string | null;
}

export function RequestInputPanel({
  text,
  onChangeText,
  onAnalyze,
  onClear,
  isLoading,
  error,
}: RequestInputPanelProps) {
  const charCount = text.length;
  const isOverLimit = charCount > MAX_CHARS;
  const canAnalyze = text.trim().length > 0 && !isOverLimit && !isLoading;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* 3-Step Visual Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          {
            step: "1. Paste",
            desc: "Drop in one raw email, WhatsApp, or note.",
          },
          {
            step: "2. Review & Verify",
            desc: "See Confirmed, Unclear & Missing items backed by quotes.",
          },
          {
            step: "3. Edit & Send Questions",
            desc: "Refine the brief & copy polite client questions.",
          },
        ].map((item) => (
          <div
            key={item.step}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-900">
              {item.step}
            </p>
            <p className="mt-1 text-xs text-slate-600">{item.desc}</p>
          </div>
        ))}
      </div>

      {/* Main Input Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-semibold text-slate-900">
              Paste Client Project Request
            </h1>
            <p className="text-xs text-slate-500">
              Zero database, zero assumptions — unverified details stay marked{" "}
              <span className="font-medium text-slate-700">To be confirmed</span>.
            </p>
          </div>
          <span
            className={`font-mono text-xs ${
              isOverLimit ? "font-semibold text-rose-600" : "text-slate-500"
            }`}
          >
            {charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()}
          </span>
        </div>

        {/* Sample Chips */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-amber-600" />
            Try a sample:
          </span>
          {SAMPLE_REQUESTS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              disabled={isLoading}
              onClick={() => onChangeText(sample.text)}
              title={sample.subtitle}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:opacity-50"
            >
              {sample.title}
            </button>
          ))}
        </div>

        {/* Textarea */}
        <div className="mt-4">
          <label htmlFor="client-request-input" className="sr-only">
            Client project request
          </label>
          <textarea
            id="client-request-input"
            rows={8}
            value={text}
            disabled={isLoading}
            onChange={(e) => onChangeText(e.target.value)}
            placeholder="Paste a client email, chat message, or project note here..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50/50 p-4 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 disabled:opacity-60"
          />
          <p className="mt-2 text-xs text-slate-500">
            Demo uses free-tier AI APIs — please avoid pasting confidential client secrets or personal data.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
          >
            {error}
          </div>
        )}

        {/* Actions */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClear}
            disabled={isLoading || text.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Request / Clear
          </button>

          <button
            type="button"
            onClick={onAnalyze}
            disabled={!canAnalyze}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing &amp; Verifying Quotes...
              </>
            ) : (
              <>
                Analyze Request
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </section>
    </div>
  );
}
