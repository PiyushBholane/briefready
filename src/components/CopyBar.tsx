"use client";

import { Check, ClipboardList, FileText, MessageSquare, Package } from "lucide-react";

export type CopyActionType =
  | "questions"
  | "deliverables"
  | "brief"
  | "full";

interface CopyBarProps {
  onCopy: (type: CopyActionType) => void;
  copiedLabel: string | null;
}

export function CopyBar({ onCopy, copiedLabel }: CopyBarProps) {
  const buttons: Array<{
    type: CopyActionType;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      type: "questions",
      label: "Client Questions",
      icon: <MessageSquare className="h-3.5 w-3.5" />,
    },
    {
      type: "deliverables",
      label: "Deliverables Checklist",
      icon: <ClipboardList className="h-3.5 w-3.5" />,
    },
    {
      type: "brief",
      label: "Draft Brief",
      icon: <FileText className="h-3.5 w-3.5" />,
    },
    {
      type: "full",
      label: "Full Package (MD)",
      icon: <Package className="h-3.5 w-3.5" />,
    },
  ];

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-slate-700">Copy:</span>
        {buttons.map((btn) => (
          <button
            key={btn.type}
            type="button"
            onClick={() => onCopy(btn.type)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 transition hover:border-slate-300 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-400"
          >
            {btn.icon}
            {btn.label}
          </button>
        ))}
      </div>

      {copiedLabel && (
        <div
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800"
        >
          <Check className="h-3.5 w-3.5" />
          Copied {copiedLabel}
        </div>
      )}
    </div>
  );
}
