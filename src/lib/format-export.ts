import type {
  ClientQuestionItem,
  DeliverableChecklistItem,
  DraftBriefState,
} from "./types";

export function formatClientQuestionsMessage(
  questions: ClientQuestionItem[]
): string {
  if (questions.length === 0) {
    return "Hi! Thanks for sharing your project details. Everything looks clear so far—let us know if there is anything else you'd like to add.";
  }

  const lines = [
    "Hi! Thanks for reaching out with your project request. To make sure we scope this accurately without guessing, could you clarify a few quick details?",
    "",
    ...questions.map(
      (q, index) => `${index + 1}. [${q.priority}] ${q.topic}: ${q.question}`
    ),
    "",
    "Once you share these details, we'll finalize the project brief and timeline. Thanks!",
  ];

  return lines.join("\n");
}

export function formatDeliverablesChecklist(
  deliverables: DeliverableChecklistItem[]
): string {
  if (deliverables.length === 0) {
    return "## Confirmed Deliverables Checklist\n\n_No deliverables confirmed yet — awaiting client clarification._";
  }

  const lines = [
    "## Confirmed Deliverables Checklist",
    "",
    ...deliverables.map(
      (item) => `- [${item.checked ? "x" : " "}] ${item.text}`
    ),
  ];

  return lines.join("\n");
}

export function formatDraftBrief(brief: DraftBriefState): string {
  return [
    "## Draft Project Brief",
    "",
    `**Project Summary / Goal:** ${brief.project_goal}`,
    `**Scope & Deliverables:** ${brief.deliverables_summary}`,
    `**Key Features:** ${brief.key_features}`,
    `**Content & Responsibilities:** ${brief.content_ownership}`,
    `**Timeline / Deadline:** ${brief.timeline_deadline}`,
    `**Constraints & Budget:** ${brief.budget_constraints}`,
    `**Definition of Done:** ${brief.definition_of_done}`,
  ].join("\n");
}

export function formatFullPackage(
  brief: DraftBriefState,
  deliverables: DeliverableChecklistItem[],
  questions: ClientQuestionItem[]
): string {
  return [
    "# BriefReady Project Intake Package",
    "",
    formatDraftBrief(brief),
    "",
    formatDeliverablesChecklist(deliverables),
    "",
    "## Client Clarification Questions",
    "",
    formatClientQuestionsMessage(questions),
  ].join("\n");
}
