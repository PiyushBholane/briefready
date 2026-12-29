"use client";

import { FileCheck2, RotateCcw, ShieldCheck } from "lucide-react";

interface HeaderProps {
  hasAnalysis: boolean;
  hasText: boolean;
  onReset: () => void;
}

export function Header({ hasAnalysis, hasText, onReset }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white shadow-xs">
            <FileCheck2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-semibold tracking-tight text-slate-900">
                BriefReady
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                <ShieldCheck className="h-3 w-3" />
                Evidence-Grounded
              </span>
            </div>
            <p className="hidden text-xs text-slate-500 sm:block">
              Turn one raw client message into a verified brief &amp; question list
            </p>
          </div>
        </div>

        {(hasAnalysis || hasText) && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Request / Clear
          </button>
        )}
      </div>
    </header>
  );
}
