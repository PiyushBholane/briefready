"use client";

import { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Quote,
} from "lucide-react";
import type { ReviewStatus, VerifiedReviewItem } from "@/lib/types";

interface ReviewItemsListProps {
  items: VerifiedReviewItem[];
  onChangeStatus: (id: string, status: ReviewStatus) => void;
  onUpdateItem: (
    id: string,
    patch: Partial<Pick<VerifiedReviewItem, "label" | "detail" | "missing_decision">>
  ) => void;
}

const STATUS_BADGE: Record<
  ReviewStatus,
  { bg: string; text: string; border: string }
> = {
  Confirmed: {
    bg: "bg-emerald-50",
    text: "text-emerald-800",
    border: "border-emerald-200",
  },
  Unclear: {
    bg: "bg-amber-50",
    text: "text-amber-800",
    border: "border-amber-200",
  },
  Missing: {
    bg: "bg-rose-50",
    text: "text-rose-800",
    border: "border-rose-200",
  },
};

export function ReviewItemsList({
  items,
  onChangeStatus,
  onUpdateItem,
}: ReviewItemsListProps) {
  const [filter, setFilter] = useState<"All" | ReviewStatus>("All");

  const counts = {
    All: items.length,
    Confirmed: items.filter((i) => i.status === "Confirmed").length,
    Unclear: items.filter((i) => i.status === "Unclear").length,
    Missing: items.filter((i) => i.status === "Missing").length,
  };

  const visibleItems =
    filter === "All" ? items : items.filter((i) => i.status === filter);

  return (
    <div className="space-y-4">
      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(["All", "Confirmed", "Unclear", "Missing"] as const).map((pill) => {
          const active = filter === pill;
          return (
            <button
              key={pill}
              type="button"
              onClick={() => setFilter(pill)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-slate-400 ${
                active
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span>{pill}</span>
              <span className="font-mono text-[11px] opacity-80">
                {counts[pill]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Items */}
      {visibleItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
          No {filter === "All" ? "" : filter.toLowerCase()} items in this view.
        </div>
      ) : (
        <div className="space-y-3">
          {visibleItems.map((item) => {
            const badge = STATUS_BADGE[item.status];
            return (
              <article
                key={item.id}
                data-item-id={item.id}
                data-status={item.status}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.bg} ${badge.text} ${badge.border}`}
                    >
                      {item.status === "Confirmed" && (
                        <CheckCircle2 className="h-3 w-3" />
                      )}
                      {item.status === "Unclear" && (
                        <AlertTriangle className="h-3 w-3" />
                      )}
                      {item.status === "Missing" && (
                        <HelpCircle className="h-3 w-3" />
                      )}
                      {item.status}
                    </span>

                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-600">
                      {item.category.replace(/_/g, " ")}
                    </span>

                    {item.verificationNote && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                        <AlertCircle className="h-3 w-3" />
                        Unverified / Flagged
                      </span>
                    )}
                  </div>

                  {/* Manual Status Override */}
                  <label className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <span>Override:</span>
                    <select
                      aria-label={`Status for ${item.label}`}
                      value={item.status}
                      onChange={(e) =>
                        onChangeStatus(item.id, e.target.value as ReviewStatus)
                      }
                      className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-800 focus:border-slate-900 focus:outline-none"
                    >
                      <option value="Confirmed">Confirmed</option>
                      <option value="Unclear">Unclear</option>
                      <option value="Missing">Missing</option>
                    </select>
                  </label>
                </div>

                {/* Editable Label & Detail */}
                <div className="mt-3 space-y-2">
                  <input
                    type="text"
                    aria-label="Item title"
                    value={item.label}
                    onChange={(e) =>
                      onUpdateItem(item.id, { label: e.target.value })
                    }
                    className="w-full rounded-md border border-transparent px-1.5 py-0.5 text-sm font-semibold text-slate-900 hover:border-slate-200 focus:border-slate-400 focus:bg-slate-50 focus:outline-none"
                  />
                  <textarea
                    rows={2}
                    aria-label="Item detail"
                    value={item.detail}
                    onChange={(e) =>
                      onUpdateItem(item.id, { detail: e.target.value })
                    }
                    className="w-full resize-y rounded-md border border-transparent px-1.5 py-1 text-xs leading-relaxed text-slate-700 hover:border-slate-200 focus:border-slate-400 focus:bg-slate-50 focus:outline-none"
                  />
                </div>

                {/* Verbatim Quote Citation */}
                {item.source_quote && (
                  <div className="mt-2 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                    <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[11px] leading-relaxed text-slate-700">
                        &ldquo;{item.source_quote}&rdquo;
                      </p>
                      {item.verificationNote && (
                        <p className="mt-1 text-[11px] text-amber-700">
                          {item.verificationNote}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {!item.source_quote && item.verificationNote && (
                  <p className="mt-2 text-[11px] text-amber-700">
                    {item.verificationNote}
                  </p>
                )}

                {/* Missing Decision */}
                {(item.status !== "Confirmed" || item.missing_decision) && (
                  <div className="mt-2.5 rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Decision Needed
                    </span>
                    <input
                      type="text"
                      aria-label="Decision needed"
                      value={item.missing_decision ?? ""}
                      placeholder="Add clarifying decision needed..."
                      onChange={(e) =>
                        onUpdateItem(item.id, {
                          missing_decision: e.target.value || null,
                        })
                      }
                      className="mt-0.5 w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
