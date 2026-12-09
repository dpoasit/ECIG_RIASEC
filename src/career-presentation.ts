type ChoiceLike = { id: string };

const choiceOrder: Record<string, string[]> = {
  "I-01": ["group-134", "group-135", "group-246"],
  "I-02": ["reagent-b", "reagent-c", "reagent-a"],
  "I-03": ["answer-16", "answer-15", "answer-18"],
  "I-04": ["clear", "rain", "heat"],
  "C-01": ["fix-amount", "delete-supply", "fix-date"],
  "C-02": ["a-2026-016", "b-2026-016", "a-2025-016"],
  "C-03": ["archive-direct", "register-project", "personnel-folder"],
  "C-04": ["swapped-code", "wrong-date", "exact-entry"],
  "A-01": ["short-note", "long-note", "rest-note"],
  "A-02": ["subject-center", "subject-left", "subject-right"],
  "A-03": ["signal", "rain", "breakfast"],
  "A-04": ["frame-center", "frame-right", "frame-left"],
  "S-01": ["demonstrate-all", "urge-faster", "guided-hint"],
  "S-02": ["empathize-step", "deny-feeling", "compare-others"],
  "S-03": ["vehicle-for-b", "split-resources", "both-to-a"],
  "S-04": ["safety-time-info", "transport-first", "notice-first"],
  "E-01": ["all-in-plan", "balanced-plan", "meeting-plan"],
  "E-02": ["premium-offer", "cheap-offer", "fit-offer"],
  "E-03": ["campus-campaign", "business-campaign", "luxury-campaign"],
  "E-04": ["backup-runbook", "cancel-runbook", "wait-runbook"],
};

export function presentedChoices<T extends ChoiceLike>(
  itemId: string,
  choices: T[],
) {
  const order = choiceOrder[itemId];
  if (!order) return [...choices];
  const byId = new Map(choices.map((choice) => [choice.id, choice]));
  const ordered = order.flatMap((id) => {
    const choice = byId.get(id);
    return choice ? [choice] : [];
  });
  return ordered.length === choices.length ? ordered : [...choices];
}

const neutralNotes: Record<string, string> = {
  "I-01": "备选样本组合；确认前可随时改选。",
  "I-03": "备选序列结果；请与相邻变化量核对。",
  "I-04": "备选天气解释；请与全部观测记录核对。",
  "C-01": "选择后在左侧标出这项方案涉及的字段。",
  "C-02": "选择后在左侧预览目录和流水号位置。",
  "C-03": "选择后在左侧预览文件经过的节点。",
  "C-04": "选择后在左侧预览完整录入结果。",
  "A-01": "可单独试听，再与主旋律比较。",
  "A-02": "选择后在左侧预览主体位置。",
  "A-03": "选择后在左侧预览故事衔接。",
  "A-04": "选择后在左侧预览取景位置。",
  "S-01": "选择后预览这句反馈的表达方式。",
  "S-02": "选择后预览这句回应的表达方式。",
  "S-03": "选择后预览两项资源的去向。",
  "S-04": "选择后预览三件事务的处理次序。",
  "E-01": "选择后预览人员、预算与时间安排。",
  "E-02": "选择后预览价格、交付与维护条件。",
  "E-03": "选择后预览受众、表达与媒介组合。",
  "E-04": "选择后预览场地、流程与通知安排。",
};

export function neutralChoiceNote(itemId: string, fallback: string) {
  return itemId === "I-02" ? fallback : (neutralNotes[itemId] ?? fallback);
}

export const neutralCompletionFeedback =
  "本次选择与完成时间已记录。接下来只需反馈你对这类活动的兴趣。";
