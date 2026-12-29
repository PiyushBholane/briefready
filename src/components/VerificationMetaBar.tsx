"use client";

import { AlertTriangle, CheckCircle2, Lock, Sparkles } from "lucide-react";
import type { ProviderMeta } from "@/lib/types";

interface VerificationMetaBarProps {
  meta: ProviderMeta;
}

export function VerificationMetaBar({ meta }: VerificationMetaBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs shadow-2xs">
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          {meta.verifiedQuotesCount} verified{" "}
          {meta.verifiedQuotesCount === 1 ? "quote" : "quotes"}
        </span>

        {meta.downgradedQuotesCount > 0 && (
          <span className="inline-flex items-center gap-1.5 font-medium text-amber-800">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
            {meta.downgradedQuotesCount} downgraded to Unclear
          </span>
        )}

        {meta.vagueTermsDetected.length > 0 && (
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <Sparkles className="h-3.5 w-3.5 text-amber-600" />
            Vague terms: {meta.vagueTermsDetected.slice(0, 5).join(", ")}
            {meta.vagueTermsDetected.length > 5
              ? ` +${meta.vagueTermsDetected.length - 5} more`
              : ""}
          </span>
        )}
      </div>

      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
        <Lock className="h-3 w-3 text-slate-500" />
        Verified in code • No data stored •{" "}
        {meta.provider === "gemini"
          ? "Gemini primary"
          : meta.fallbackUsed
            ? "Groq fallback"
            : "Groq"}
      </span>
    </div>
  );
}
