"use client";

export type ActiveReviewTab = "items" | "brief" | "questions";

interface ReviewTabsProps {
  activeTab: ActiveReviewTab;
  onChangeTab: (tab: ActiveReviewTab) => void;
  itemsCount: number;
  deliverablesCount: number;
  questionsCount: number;
}

export function ReviewTabs({
  activeTab,
  onChangeTab,
  itemsCount,
  deliverablesCount,
  questionsCount,
}: ReviewTabsProps) {
  const tabs: Array<{
    id: ActiveReviewTab;
    label: string;
    count: number;
  }> = [
    { id: "items", label: "Review Items", count: itemsCount },
    {
      id: "brief",
      label: "Draft Brief & Checklist",
      count: deliverablesCount,
    },
    { id: "questions", label: "Client Questions", count: questionsCount },
  ];

  return (
    <div
      role="tablist"
      aria-label="Review sections"
      className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-100/80 p-1"
    >
      {tabs.map((tab) => {
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChangeTab(tab.id)}
            className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-slate-400 ${
              active
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                active
                  ? "bg-slate-900 text-white"
                  : "bg-slate-200/80 text-slate-700"
              }`}
            >
              {tab.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
