"use client";

import { AlertTriangle, FileText } from "lucide-react";

interface OriginalTextPaneProps {
  originalText: string;
  vagueTermsCount: number;
}

export function OriginalTextPane({
  originalText,
  vagueTermsCount,
}: OriginalTextPaneProps) {
  return (
    <aside
      aria-label="Original pasted client request"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-slate-600" />
          <h2 className="text-sm font-semibold text-slate-900">
            Original Request (Verbatim)
          </h2>
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
            vagueTermsCount > 0
              ? "border-amber-200 bg-amber-50 text-amber-800"
              : "border-slate-200 bg-slate-50 text-slate-600"
          }`}
        >
          {vagueTermsCount > 0 && <AlertTriangle className="h-3 w-3" />}
          {vagueTermsCount} vague {vagueTermsCount === 1 ? "term" : "terms"} flagged
        </span>
      </div>

      <div className="mt-4 whitespace-pre-wrap break-words rounded-xl border border-slate-100 bg-slate-50/70 p-4 font-mono text-xs leading-relaxed text-slate-800">
        {originalText}
      </div>

      <p className="mt-3 text-[11px] text-slate-500">
        Read-only source of truth. Every Confirmed or Unclear quote on the right is verified against this exact text.
      </p>
    </aside>
  );
}
