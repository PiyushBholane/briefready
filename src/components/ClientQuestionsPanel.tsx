"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from "lucide-react";
import type { ClientQuestionItem, QuestionPriority } from "@/lib/types";

interface ClientQuestionsPanelProps {
  questions: ClientQuestionItem[];
  onUpdateQuestion: (
    id: string,
    patch: Partial<ClientQuestionItem>
  ) => void;
  onDeleteQuestion: (id: string) => void;
  onMoveQuestion: (index: number, direction: -1 | 1) => void;
  onAddQuestion: (question: string, priority: QuestionPriority) => void;
  onCopyQuestions: () => void;
}

const PRIORITY_STYLE: Record<QuestionPriority, string> = {
  High: "border-rose-200 bg-rose-50 text-rose-800",
  Medium: "border-amber-200 bg-amber-50 text-amber-800",
  Low: "border-slate-200 bg-slate-100 text-slate-700",
};

export function ClientQuestionsPanel({
  questions,
  onUpdateQuestion,
  onDeleteQuestion,
  onMoveQuestion,
  onAddQuestion,
  onCopyQuestions,
}: ClientQuestionsPanelProps) {
  const [newQuestion, setNewQuestion] = useState("");
  const [newPriority, setNewPriority] = useState<QuestionPriority>("High");

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newQuestion.trim();
    if (!trimmed) return;
    onAddQuestion(trimmed, newPriority);
    setNewQuestion("");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Prioritized Client Questions
          </h3>
          <p className="text-xs text-slate-500">
            Edit, reorder, or remove questions before sending to your client.
          </p>
        </div>

        <button
          type="button"
          onClick={onCopyQuestions}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white shadow-xs transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900"
        >
          <Copy className="h-3.5 w-3.5" />
          Copy Questions for Client
        </button>
      </div>

      {questions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
          No open questions left. Add one below if needed.
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((q, index) => (
            <div
              key={q.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-400">
                    #{index + 1}
                  </span>
                  <select
                    aria-label="Question priority"
                    value={q.priority}
                    onChange={(e) =>
                      onUpdateQuestion(q.id, {
                        priority: e.target.value as QuestionPriority,
                      })
                    }
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold focus:outline-none ${PRIORITY_STYLE[q.priority]}`}
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                  <input
                    type="text"
                    aria-label="Question topic"
                    value={q.topic}
                    onChange={(e) =>
                      onUpdateQuestion(q.id, { topic: e.target.value })
                    }
                    className="rounded border border-transparent px-1.5 py-0.5 text-xs font-semibold text-slate-700 hover:border-slate-200 focus:border-slate-400 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => onMoveQuestion(index, -1)}
                    aria-label="Move question up"
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={index === questions.length - 1}
                    onClick={() => onMoveQuestion(index, 1)}
                    aria-label="Move question down"
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteQuestion(q.id)}
                    aria-label="Delete question"
                    className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <textarea
                rows={2}
                aria-label="Client question text"
                value={q.question}
                onChange={(e) =>
                  onUpdateQuestion(q.id, { question: e.target.value })
                }
                className="mt-2.5 w-full resize-y rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs leading-relaxed text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
              />

              <input
                type="text"
                aria-label="Why this question matters"
                value={q.why_it_matters}
                onChange={(e) =>
                  onUpdateQuestion(q.id, { why_it_matters: e.target.value })
                }
                placeholder="Why it matters..."
                className="mt-2 w-full bg-transparent text-[11px] text-slate-500 focus:outline-none"
              />
            </div>
          ))}
        </div>
      )}

      {/* Add Question */}
      <form
        onSubmit={handleAdd}
        className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3"
      >
        <select
          aria-label="New question priority"
          value={newPriority}
          onChange={(e) => setNewPriority(e.target.value as QuestionPriority)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none"
        >
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        <input
          type="text"
          value={newQuestion}
          onChange={(e) => setNewQuestion(e.target.value)}
          placeholder="Add a custom question for the client..."
          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={!newQuestion.trim()}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </form>
    </div>
  );
}
