"use client";

import { useState } from "react";
import { CheckSquare, Plus, Square, Trash2 } from "lucide-react";
import type { DeliverableChecklistItem, DraftBriefState } from "@/lib/types";
import { TO_BE_CONFIRMED } from "@/lib/verify";

interface EditableBriefPanelProps {
  brief: DraftBriefState;
  onUpdateBriefField: (field: keyof DraftBriefState, value: string) => void;
  deliverables: DeliverableChecklistItem[];
  onToggleDeliverable: (id: string) => void;
  onUpdateDeliverable: (id: string, text: string) => void;
  onDeleteDeliverable: (id: string) => void;
  onAddDeliverable: (text: string) => void;
}

const BRIEF_FIELDS: Array<{
  key: keyof DraftBriefState;
  label: string;
}> = [
  { key: "project_goal", label: "Project Summary / Goal" },
  { key: "deliverables_summary", label: "Scope & Pages / Deliverables" },
  { key: "key_features", label: "Key Features" },
  { key: "content_ownership", label: "Content & Responsibilities" },
  { key: "timeline_deadline", label: "Timeline / Deadline" },
  { key: "budget_constraints", label: "Constraints & Budget" },
  { key: "definition_of_done", label: "Definition of Done" },
];

export function EditableBriefPanel({
  brief,
  onUpdateBriefField,
  deliverables,
  onToggleDeliverable,
  onUpdateDeliverable,
  onDeleteDeliverable,
  onAddDeliverable,
}: EditableBriefPanelProps) {
  const [newDeliverable, setNewDeliverable] = useState("");

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newDeliverable.trim();
    if (!trimmed) return;
    onAddDeliverable(trimmed);
    setNewDeliverable("");
  }

  return (
    <div className="space-y-6">
      {/* Draft Brief Fields */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Editable Draft Project Brief
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Populated strictly from verified Confirmed items. Unresolved fields default to{" "}
            <span className="font-mono text-slate-700">To be confirmed</span>.
          </p>
        </div>

        <div className="mt-4 space-y-4">
          {BRIEF_FIELDS.map(({ key, label }) => {
            const val = brief[key];
            const isTbc =
              val.trim().toLowerCase() === TO_BE_CONFIRMED.toLowerCase();

            return (
              <div key={key} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`brief-${key}`}
                    className="text-xs font-semibold text-slate-800"
                  >
                    {label}
                  </label>
                  {isTbc && (
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                      To be confirmed
                    </span>
                  )}
                </div>
                <textarea
                  id={`brief-${key}`}
                  rows={2}
                  value={val}
                  onChange={(e) => onUpdateBriefField(key, e.target.value)}
                  className={`w-full resize-y rounded-lg border px-3 py-2 text-xs leading-relaxed focus:border-slate-900 focus:bg-white focus:outline-none ${
                    isTbc
                      ? "border-amber-200 bg-amber-50/30 text-slate-700"
                      : "border-slate-200 bg-slate-50/50 text-slate-900"
                  }`}
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* Confirmed Deliverables Checklist */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Confirmed Deliverables Checklist
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Only explicitly confirmed deliverables appear here. Add, edit, or check off items below.
          </p>
        </div>

        <div className="mt-4 space-y-2">
          {deliverables.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-4 text-center text-xs text-slate-500">
              No concrete deliverables were confirmed in the request yet. Add one below once agreed with the client.
            </div>
          ) : (
            deliverables.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/40 px-3 py-2"
              >
                <button
                  type="button"
                  onClick={() => onToggleDeliverable(item.id)}
                  aria-label={
                    item.checked
                      ? `Uncheck ${item.text}`
                      : `Check ${item.text}`
                  }
                  className="shrink-0 text-slate-600 hover:text-slate-900 focus:outline-none"
                >
                  {item.checked ? (
                    <CheckSquare className="h-4 w-4 text-emerald-700" />
                  ) : (
                    <Square className="h-4 w-4" />
                  )}
                </button>
                <input
                  type="text"
                  aria-label="Deliverable text"
                  value={item.text}
                  onChange={(e) =>
                    onUpdateDeliverable(item.id, e.target.value)
                  }
                  className={`min-w-0 flex-1 bg-transparent text-xs focus:outline-none ${
                    item.checked
                      ? "text-slate-400 line-through"
                      : "text-slate-800"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => onDeleteDeliverable(item.id)}
                  aria-label={`Remove ${item.text}`}
                  className="shrink-0 rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-700 focus:outline-none"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleAdd} className="mt-3 flex gap-2">
          <input
            type="text"
            value={newDeliverable}
            onChange={(e) => setNewDeliverable(e.target.value)}
            placeholder="Add a confirmed deliverable..."
            className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!newDeliverable.trim()}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>
      </section>
    </div>
  );
}
