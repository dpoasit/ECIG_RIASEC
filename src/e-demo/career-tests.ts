export type DecisionChoice = {
  id: string;
  label: string;
  detail: string;
  correct: boolean;
  quality: number;
};

export type DecisionTestDefinition = {
  levelId: "E";
  itemId: `E-${string}`;
  doorIndex: number;
  spaceName: string;
  clusterName: string;
  roles: string[];
  ability: string;
  taskName: string;
  taskSummary: string;
  instruction: string;
  observationDimensions: string[];
  accent: string;
  board: "operations" | "sales" | "marketing" | "venture";
  sceneLabel: string;
  choices: DecisionChoice[];
  hint: string;
};

const choice = (
  id: string,
  label: string,
  detail: string,
  correct: boolean,
  quality: number,
): DecisionChoice => ({ id, label, detail, correct, quality });

export const decisionTests: DecisionTestDefinition[] = [
  {
    levelId: "E",
    itemId: "E-01",
    doorIndex: 0,
    spaceName: "经营管理空间",
    clusterName: "经营管理职业簇",
    roles: ["厂长", "公司经理", "企业管理咨询人员"],
    ability: "在有限条件下安排资源并守住目标",
    taskName: "安排明天的产品演示",
    taskSummary:
      "团队只有 5 人、6 万预算和 8 小时。选择一套能按时交付，又保留检查与应变空间的安排。",
    instruction:
      "对照左侧的时间、人员和预算限制。点选方案后，调度台会预览资源占用和风险。",
    observationDimensions: ["目标意识", "资源权衡", "决策倾向"],
    accent: "#ef5447",
    board: "operations",
    sceneLabel: "经营调度台 / 明日演示项目",
    choices: [
      choice(
        "balanced-plan",
        "3 人制作、2 人检查，使用 4 万并预留 2 小时",
        "主要工作能完成，同时保留复核人员、预算和应变时间。",
        true,
        100,
      ),
      choice(
        "all-in-plan",
        "5 人全部制作，用满 6 万，不安排检查",
        "推进速度快，但没有复核和突发情况的缓冲。",
        false,
        62,
      ),
      choice(
        "meeting-plan",
        "2 人制作，先开 4 小时筹备会，只使用 2 万",
        "节省预算，但剩余制作时间和执行人手不足。",
        false,
        38,
      ),
    ],
    hint: "不只看是否用满资源，还要给检查和突发情况留下余量。",
  },
  {
    levelId: "E",
    itemId: "E-02",
    doorIndex: 1,
    spaceName: "销售商务空间",
    clusterName: "销售商务职业簇",
    roles: ["销售员", "不动产推销员", "销售部长"],
    ability: "识别客户真正关心的条件并提出合适方案",
    taskName: "回应一位谨慎的客户",
    taskSummary:
      "客户预算不超过 2.5 万，希望两周内交付，并且很在意后续维护。选择最贴合需求的回应。",
    instruction: "先看客户的三项明确条件，再比较价格、交付期和维护承诺。",
    observationDimensions: ["需求判断", "说服策略", "机会敏感度"],
    accent: "#f15a49",
    board: "sales",
    sceneLabel: "商务会谈 / 客户需求摘要",
    choices: [
      choice(
        "fit-offer",
        "推荐 2.3 万基础方案，14 天交付并含一年维护",
        "价格、交付时间和维护需求全部被回应。",
        true,
        100,
      ),
      choice(
        "premium-offer",
        "推荐 3.6 万旗舰方案，强调功能最多",
        "功能丰富，但明显超过客户预算。",
        false,
        48,
      ),
      choice(
        "cheap-offer",
        "推荐 1.8 万快速方案，但不提供后续维护",
        "价格和速度合适，却忽略客户最担心的维护问题。",
        false,
        58,
      ),
    ],
    hint: "客户已经说出了三个条件；合适的方案应该同时照顾它们。",
  },
  {
    levelId: "E",
    itemId: "E-03",
    doorIndex: 2,
    spaceName: "传播营销空间",
    clusterName: "传播营销职业簇",
    roles: ["电视广播制作人", "广告部长"],
    ability: "把受众、产品卖点和传播渠道组合起来",
    taskName: "为便携学习灯选择传播方案",
    taskSummary:
      "产品面向大学新生，主打价格友好和宿舍便携。选择最可能带来试用登记的传播组合。",
    instruction:
      "让受众、使用场景和媒介彼此匹配。点选后，左侧会连成一条传播路径。",
    observationDimensions: ["受众意识", "方案组合", "结果导向"],
    accent: "#ef493f",
    board: "marketing",
    sceneLabel: "传播策划台 / 新生试用招募",
    choices: [
      choice(
        "campus-campaign",
        "宿舍夜读场景 + 校园短视频 + 试用二维码",
        "受众、场景、媒介与登记目标形成完整路径。",
        true,
        100,
      ),
      choice(
        "business-campaign",
        "参数长文 + 商务报刊 + 电话咨询",
        "信息完整，但媒介和表达方式不贴近大学新生。",
        false,
        44,
      ),
      choice(
        "luxury-campaign",
        "高端礼品定位 + 商场大屏 + 到店预约",
        "传播形式醒目，但产品定位和使用场景发生偏离。",
        false,
        35,
      ),
    ],
    hint: "从“谁会用、在哪里用、看完要做什么”三个问题来判断。",
  },
  {
    levelId: "E",
    itemId: "E-04",
    doorIndex: 3,
    spaceName: "创业活动空间",
    clusterName: "创业活动职业簇",
    roles: ["体育活动主办者", "个体工商者"],
    ability: "快速调整安排并控制突发风险",
    taskName: "处理活动开始前的突发情况",
    taskSummary:
      "户外创新展 16:00 开始，但天气预警提前，主讲人还会迟到 20 分钟。选择最稳妥的现场调整。",
    instruction: "目标是让活动按时开始，并让来宾和工作人员知道新的安排。",
    observationDimensions: ["快速决策", "组织协调", "风险承担"],
    accent: "#f0644e",
    board: "venture",
    sceneLabel: "活动控制台 / 开场前 40 分钟",
    choices: [
      choice(
        "backup-runbook",
        "转入备用室内场地，先做产品演示，并同步通知来宾",
        "同时处理天气、空档和信息同步，活动仍能准时开始。",
        true,
        100,
      ),
      choice(
        "wait-runbook",
        "保持原场地和流程，等待主讲人到场再开始",
        "没有应对天气风险，活动也会延迟。",
        false,
        28,
      ),
      choice(
        "cancel-runbook",
        "立即取消整场活动，之后再决定是否重办",
        "规避了现场风险，但没有利用备用场地和可调整流程。",
        false,
        46,
      ),
    ],
    hint: "好的应变方案要同时解决场地、时间空档和信息通知。",
  },
];

export const decisionTestByDoor = new Map(
  decisionTests.map((test) => [test.doorIndex, test]),
);

export const TEST_DURATION_MS = 30_000;

export type DecisionResult = {
  choiceId: string | null;
  correct: boolean;
  correctnessScore: number;
  qualityScore: number;
  strategyScore: number;
  rawScore: number;
  elapsedMs: number;
  timedOut: boolean;
  selectionChanges: number;
  hintUsed: boolean;
  totalActions: number;
};

const round2 = (value: number) => Math.round(value * 100) / 100;
const clamp = (value: number) => Math.max(0, Math.min(100, value));

export class DecisionTestRun {
  readonly definition: DecisionTestDefinition;
  elapsedMs = 0;
  selectedId: string | null = null;
  selectionChanges = 0;
  hintUsed = false;
  totalActions = 0;
  finished = false;
  result: DecisionResult | null = null;

  constructor(definition: DecisionTestDefinition) {
    this.definition = definition;
  }

  get remainingMs() {
    return Math.max(0, TEST_DURATION_MS - this.elapsedMs);
  }

  select(choiceId: string) {
    if (
      this.finished ||
      !this.definition.choices.some((item) => item.id === choiceId)
    )
      return false;
    if (this.selectedId && this.selectedId !== choiceId)
      this.selectionChanges++;
    if (this.selectedId !== choiceId) this.totalActions++;
    this.selectedId = choiceId;
    return true;
  }

  useHint() {
    if (this.finished || this.hintUsed) return false;
    this.hintUsed = true;
    this.totalActions++;
    return true;
  }

  tick(deltaMs: number) {
    if (this.finished || !Number.isFinite(deltaMs) || deltaMs <= 0) return;
    this.elapsedMs = Math.min(TEST_DURATION_MS, this.elapsedMs + deltaMs);
    if (this.elapsedMs >= TEST_DURATION_MS) this.finish(true);
  }

  finish(timedOut = false) {
    if (this.finished) return this.result;
    if (!timedOut && !this.selectedId) return null;
    const selected = this.definition.choices.find(
      (item) => item.id === this.selectedId,
    );
    const correctnessScore = selected?.correct ? 100 : 0;
    const qualityScore = selected?.quality ?? 0;
    const strategyScore = clamp(
      100 -
        this.selectionChanges * 10 -
        (this.hintUsed ? 20 : 0) -
        (timedOut ? 35 : 0),
    );
    this.finished = true;
    this.result = {
      choiceId: selected?.id ?? null,
      correct: selected?.correct ?? false,
      correctnessScore,
      qualityScore,
      strategyScore,
      rawScore: round2(
        correctnessScore * 0.5 + qualityScore * 0.3 + strategyScore * 0.2,
      ),
      elapsedMs: Math.round(this.elapsedMs),
      timedOut,
      selectionChanges: this.selectionChanges,
      hintUsed: this.hintUsed,
      totalActions: this.totalActions,
    };
    return this.result;
  }
}

export type AnonymousDecisionRecord = {
  schemaVersion: 1;
  recordId: string;
  anonymousSessionId: string;
  levelId: "E";
  testItemId: string;
  spaceId: string;
  spaceName: string;
  clusterName: string;
  gameBehaviorMetrics: {
    selectedChoiceId: string | null;
    correct: boolean;
    totalActions: number;
    selectionChanges: number;
    hintUsed: boolean;
    timedOut: boolean;
    decisionTimeMs: number;
  };
  componentScores: {
    correctness: number;
    quality: number;
    strategy: number;
    weights: { correctness: 0.5; quality: 0.3; strategy: 0.2 };
  };
  rawScore: number;
  standardizedScore: null;
  standardization: {
    status: "pending_sample_calibration";
    intendedMethods: ["percentile", "z_score"];
  };
  interestScore: 1 | 2 | 3 | 4 | 5;
  completionTimeMs: number;
  completedAt: string;
};

export const RECORD_STORAGE_KEY = "seeking-light.e-career-records.v1";
export const SESSION_STORAGE_KEY = "seeking-light.e-anonymous-session.v1";

function randomId(prefix: string) {
  const uuid = globalThis.crypto?.randomUUID?.();
  return `${prefix}-${uuid ?? Math.random().toString(36).slice(2)}`;
}

export function anonymousSessionId(storage: Storage) {
  const existing = storage.getItem(SESSION_STORAGE_KEY);
  if (existing) return existing;
  const id = randomId("run");
  storage.setItem(SESSION_STORAGE_KEY, id);
  return id;
}

export function createAnonymousRecord(
  definition: DecisionTestDefinition,
  result: DecisionResult,
  interestScore: 1 | 2 | 3 | 4 | 5,
  sessionId: string,
): AnonymousDecisionRecord {
  return {
    schemaVersion: 1,
    recordId: randomId("e-test"),
    anonymousSessionId: sessionId,
    levelId: "E",
    testItemId: definition.itemId,
    spaceId: String(definition.doorIndex),
    spaceName: definition.spaceName,
    clusterName: definition.clusterName,
    gameBehaviorMetrics: {
      selectedChoiceId: result.choiceId,
      correct: result.correct,
      totalActions: result.totalActions,
      selectionChanges: result.selectionChanges,
      hintUsed: result.hintUsed,
      timedOut: result.timedOut,
      decisionTimeMs: result.elapsedMs,
    },
    componentScores: {
      correctness: result.correctnessScore,
      quality: result.qualityScore,
      strategy: result.strategyScore,
      weights: { correctness: 0.5, quality: 0.3, strategy: 0.2 },
    },
    rawScore: result.rawScore,
    standardizedScore: null,
    standardization: {
      status: "pending_sample_calibration",
      intendedMethods: ["percentile", "z_score"],
    },
    interestScore,
    completionTimeMs: result.elapsedMs,
    completedAt: new Date().toISOString(),
  };
}

export function readAnonymousRecords(storage: Storage) {
  try {
    const parsed = JSON.parse(storage.getItem(RECORD_STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? (parsed as AnonymousDecisionRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveAnonymousRecord(
  storage: Storage,
  record: AnonymousDecisionRecord,
) {
  const records = [...readAnonymousRecords(storage), record];
  storage.setItem(RECORD_STORAGE_KEY, JSON.stringify(records));
  return records;
}
