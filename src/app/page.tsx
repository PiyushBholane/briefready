"use client";

import { useRef, useState } from "react";
import { ClientQuestionsPanel } from "@/components/ClientQuestionsPanel";
import { CopyBar, type CopyActionType } from "@/components/CopyBar";
import { EditableBriefPanel } from "@/components/EditableBriefPanel";
import { Header } from "@/components/Header";
import { OriginalTextPane } from "@/components/OriginalTextPane";
import { RequestInputPanel } from "@/components/RequestInputPanel";
import { ReviewItemsList } from "@/components/ReviewItemsList";
import { ReviewTabs, type ActiveReviewTab } from "@/components/ReviewTabs";
import { VerificationMetaBar } from "@/components/VerificationMetaBar";
import {
  formatClientQuestionsMessage,
  formatDeliverablesChecklist,
  formatDraftBrief,
  formatFullPackage,
} from "@/lib/format-export";
import type {
  AnalysisResponse,
  ClientQuestionItem,
  DeliverableChecklistItem,
  DraftBriefState,
  ProviderMeta,
  QuestionPriority,
  ReviewStatus,
  VerifiedReviewItem,
} from "@/lib/types";

export default function HomePage() {
  const [requestText, setRequestText] = useState("");
  const [submittedText, setSubmittedText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Analysis & editable workspace state (in-memory only, zero persistence)
  const [meta, setMeta] = useState<ProviderMeta | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [items, setItems] = useState<VerifiedReviewItem[]>([]);
  const [brief, setBrief] = useState<DraftBriefState | null>(null);
  const [deliverables, setDeliverables] = useState<DeliverableChecklistItem[]>(
    []
  );
  const [questions, setQuestions] = useState<ClientQuestionItem[]>([]);

  // Navigation & UI state
  const [mobilePane, setMobilePane] = useState<"original" | "review">("review");
  const [activeTab, setActiveTab] = useState<ActiveReviewTab>("items");
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAnalyzeAtRef = useRef<number>(0);

  const hasAnalysis = meta !== null && brief !== null;

  function showCopiedToast(label: string) {
    setCopiedLabel(label);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopiedLabel(null);
    }, 2200);
  }

  async function handleCopy(type: CopyActionType) {
    if (!brief) return;

    let payload = "";
    let label = "";

    switch (type) {
      case "questions":
        payload = formatClientQuestionsMessage(questions);
        label = "Client Questions";
        break;
      case "deliverables":
        payload = formatDeliverablesChecklist(deliverables);
        label = "Deliverables Checklist";
        break;
      case "brief":
        payload = formatDraftBrief(brief);
        label = "Draft Brief";
        break;
      case "full":
        payload = formatFullPackage(brief, deliverables, questions);
        label = "Full Package";
        break;
    }

    try {
      await navigator.clipboard.writeText(payload);
      showCopiedToast(label);
    } catch {
      setError("Could not access clipboard. Please copy manually.");
    }
  }

  function handleReset() {
    setRequestText("");
    setSubmittedText("");
    setError(null);
    setMeta(null);
    setSummary(null);
    setItems([]);
    setBrief(null);
    setDeliverables([]);
    setQuestions([]);
    setActiveTab("items");
    setMobilePane("review");
    setCopiedLabel(null);
  }

  async function handleAnalyze() {
    const trimmed = requestText.trim();
    if (!trimmed || isLoading) return;

    const now = Date.now();
    if (now - lastAnalyzeAtRef.current < 2000) {
      setError("Please wait a couple of seconds before analyzing again.");
      return;
    }
    lastAnalyzeAtRef.current = now;

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });

      const data = (await res.json()) as AnalysisResponse & { error?: string };

      if (!res.ok) {
        setError(
          data.error || "Unable to analyze the request right now. Please retry."
        );
        return;
      }

      setSubmittedText(trimmed);
      setMeta(data.meta);
      setSummary(data.summary_confirmed_only);
      setItems(data.items);
      setBrief(data.draft_brief);
      setDeliverables(
        data.confirmed_deliverables.map((text, idx) => ({
          id: `deliv-${idx}-${Date.now()}`,
          text,
          checked: false,
        }))
      );
      setQuestions(data.client_questions);
      setActiveTab("items");
      setMobilePane("review");
    } catch {
      setError("Network error while reaching the analysis service. Please retry.");
    } finally {
      setIsLoading(false);
    }
  }

  function handleChangeItemStatus(id: string, status: ReviewStatus) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item))
    );
  }

  function handleUpdateItem(
    id: string,
    patch: Partial<
      Pick<VerifiedReviewItem, "label" | "detail" | "missing_decision">
    >
  ) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }

  function handleUpdateBriefField(
    field: keyof DraftBriefState,
    value: string
  ) {
    setBrief((prev) => (prev ? { ...prev, [field]: value } : prev));
  }

  function handleToggleDeliverable(id: string) {
    setDeliverables((prev) =>
      prev.map((d) => (d.id === id ? { ...d, checked: !d.checked } : d))
    );
  }

  function handleUpdateDeliverable(id: string, text: string) {
    setDeliverables((prev) =>
      prev.map((d) => (d.id === id ? { ...d, text } : d))
    );
  }

  function handleDeleteDeliverable(id: string) {
    setDeliverables((prev) => prev.filter((d) => d.id !== id));
  }

  function handleAddDeliverable(text: string) {
    setDeliverables((prev) => [
      ...prev,
      { id: `deliv-${Date.now()}`, text, checked: false },
    ]);
  }

  function handleUpdateQuestion(
    id: string,
    patch: Partial<ClientQuestionItem>
  ) {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, ...patch } : q))
    );
  }

  function handleDeleteQuestion(id: string) {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  }

  function handleMoveQuestion(index: number, direction: -1 | 1) {
    setQuestions((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  }

  function handleAddQuestion(question: string, priority: QuestionPriority) {
    setQuestions((prev) => [
      ...prev,
      {
        id: `q-custom-${Date.now()}`,
        priority,
        topic: "Additional Clarification",
        question,
        why_it_matters: "Added manually during brief review.",
      },
    ]);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        hasAnalysis={hasAnalysis}
        hasText={requestText.length > 0}
        onReset={handleReset}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
        {!hasAnalysis && !isLoading && (
          <RequestInputPanel
            text={requestText}
            onChangeText={setRequestText}
            onAnalyze={handleAnalyze}
            onClear={handleReset}
            isLoading={isLoading}
            error={error}
          />
        )}

        {/* Loading Skeleton */}
        {isLoading && (
          <div className="mx-auto max-w-5xl space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-900 border-t-transparent" />
                <p className="text-sm font-medium text-slate-800">
                  Extracting facts, verifying verbatim quotes, and scanning for vague terms...
                </p>
              </div>
              <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
                <div className="space-y-3">
                  <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
                  <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
                  <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Side-by-Side Workspace */}
        {hasAnalysis && !isLoading && meta && brief && (
          <div className="space-y-4">
            <VerificationMetaBar meta={meta} />

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800"
              >
                {error}
              </div>
            )}

            {/* Mobile Original / Review Toggle */}
            <div className="flex rounded-xl border border-slate-200 bg-slate-100 p-1 lg:hidden">
              <button
                type="button"
                onClick={() => setMobilePane("original")}
                className={`flex-1 rounded-lg py-2 text-xs font-medium transition ${
                  mobilePane === "original"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                Original Request
              </button>
              <button
                type="button"
                onClick={() => setMobilePane("review")}
                className={`flex-1 rounded-lg py-2 text-xs font-medium transition ${
                  mobilePane === "review"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                Structured Review
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              {/* Left Column: Verbatim Original */}
              <div
                className={`lg:col-span-5 lg:sticky lg:top-20 lg:self-start ${
                  mobilePane === "original" ? "block" : "hidden lg:block"
                }`}
              >
                <OriginalTextPane
                  originalText={submittedText}
                  vagueTermsCount={meta.vagueTermsDetected.length}
                />
              </div>

              {/* Right Column: Structured Review, Brief, Questions */}
              <div
                className={`space-y-4 lg:col-span-7 ${
                  mobilePane === "review" ? "block" : "hidden lg:block"
                }`}
              >
                <CopyBar onCopy={handleCopy} copiedLabel={copiedLabel} />

                {summary && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 px-4 py-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
                      Confirmed Summary
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-800">
                      {summary}
                    </p>
                  </div>
                )}

                <ReviewTabs
                  activeTab={activeTab}
                  onChangeTab={setActiveTab}
                  itemsCount={items.length}
                  deliverablesCount={deliverables.length}
                  questionsCount={questions.length}
                />

                {activeTab === "items" && (
                  <ReviewItemsList
                    items={items}
                    onChangeStatus={handleChangeItemStatus}
                    onUpdateItem={handleUpdateItem}
                  />
                )}

                {activeTab === "brief" && (
                  <EditableBriefPanel
                    brief={brief}
                    onUpdateBriefField={handleUpdateBriefField}
                    deliverables={deliverables}
                    onToggleDeliverable={handleToggleDeliverable}
                    onUpdateDeliverable={handleUpdateDeliverable}
                    onDeleteDeliverable={handleDeleteDeliverable}
                    onAddDeliverable={handleAddDeliverable}
                  />
                )}

                {activeTab === "questions" && (
                  <ClientQuestionsPanel
                    questions={questions}
                    onUpdateQuestion={handleUpdateQuestion}
                    onDeleteQuestion={handleDeleteQuestion}
                    onMoveQuestion={handleMoveQuestion}
                    onAddQuestion={handleAddQuestion}
                    onCopyQuestions={() => handleCopy("questions")}
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
