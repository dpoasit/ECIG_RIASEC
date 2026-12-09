export type DecisionChoice = {
  id: string;
  label: string;
  detail: string;
  correct: boolean;
  quality: number;
};

export type DecisionTestDefinition = {
  levelId: "S";
  itemId: `S-${string}`;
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
  board: "guidance" | "support" | "service" | "community";
  sceneLabel: string;
  sceneTitle: string;
  sceneFacts: string[];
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
    levelId: "S",
    itemId: "S-01",
    doorIndex: 0,
    spaceName: "教育指导空间",
    clusterName: "教育指导职业簇",
    roles: ["小学教师", "中学教师", "体育教练"],
    ability: "看懂学习状态并给出合适反馈",
    taskName: "帮学习者完成最后一步",
    taskSummary: "新同伴连续两次装错零件，现在停在最后一步。选择一种帮助方式。",
    instruction:
      "目标不是替它完成，而是让它看懂连接方向并自己装好。点选一种反馈方式，左侧会预览学习者的变化。",
    observationDimensions: ["状态识别", "反馈选择", "帮助他人倾向"],
    accent: "#8fb96d",
    board: "guidance",
    sceneLabel: "学习记录 / 第 3 步",
    sceneTitle: "连接方向连续出错 2 次",
    sceneFacts: [
      "前两步已独立完成",
      "能看懂形状，但分不清接口方向",
      "当前状态：犹豫，等待反馈",
    ],
    choices: [
      choice(
        "guided-hint",
        "指出方向标记，让它再试一次",
        "给出刚好够用的提示，保留自主完成的机会。",
        true,
        100,
      ),
      choice(
        "demonstrate-all",
        "完整示范并替它装好",
        "能马上完成，但学习者没有练习关键一步。",
        false,
        68,
      ),
      choice(
        "urge-faster",
        "催它快一点，不提供新线索",
        "增加压力，却没有解决它看不懂方向的问题。",
        false,
        20,
      ),
    ],
    hint: "它已经会前两步，只缺少“接口朝哪边”的线索。",
  },
  {
    levelId: "S",
    itemId: "S-02",
    doorIndex: 1,
    spaceName: "心理支持空间",
    clusterName: "心理支持职业簇",
    roles: ["精神科医生", "心理咨询员"],
    ability: "识别情绪线索并给出支持性回应",
    taskName: "回应一位紧张的同伴",
    taskSummary: "同伴即将上台汇报，反复说自己一定会搞砸。选择第一句回应。",
    instruction:
      "先接住它此刻的感受，再帮助它把压力缩小成可以完成的一步。点选回应，观察左侧情绪变化。",
    observationDimensions: ["情绪线索识别", "同理回应", "关系敏感度"],
    accent: "#71b68a",
    board: "support",
    sceneLabel: "情绪信号 / 汇报前 3 分钟",
    sceneTitle: "“大家都在等我，我一定会搞砸。”",
    sceneFacts: [
      "语速很快，重复检查资料",
      "肩膀收紧，回避目光",
      "当前紧张值：82 / 100",
    ],
    choices: [
      choice(
        "empathize-step",
        "先确认紧张，再一起准备开场第一句",
        "承认感受，并把任务拆成可行动的一小步。",
        true,
        100,
      ),
      choice(
        "deny-feeling",
        "告诉它“别紧张，这没什么”",
        "出发点友善，但忽略了对方已经出现的情绪线索。",
        false,
        55,
      ),
      choice(
        "compare-others",
        "说别人都能做到，让它不要拖延",
        "比较和催促可能让压力继续升高。",
        false,
        15,
      ),
    ],
    hint: "有效的第一步通常是先让对方感到被理解，再讨论具体行动。",
  },
  {
    levelId: "S",
    itemId: "S-03",
    doorIndex: 2,
    spaceName: "社会服务空间",
    clusterName: "社会服务职业簇",
    roles: ["福利机构负责人", "婚姻介绍服务人员"],
    ability: "理解需求并把有限资源配到合适位置",
    taskName: "为两位来访者匹配帮助",
    taskSummary:
      "服务站只有一辆无障碍车和一名代办志愿者。把资源用在最合适的人身上。",
    instruction:
      "轮椅使用者今天必须复诊；独居老人需要取药但不必亲自到场。选择一套同时照顾两人需求的安排。",
    observationDimensions: ["需求理解", "多方协调", "兼顾他人"],
    accent: "#69ad91",
    board: "service",
    sceneLabel: "资源匹配 / 2 人 · 2 项资源",
    sceneTitle: "无障碍车 × 1　代办志愿者 × 1",
    sceneFacts: [
      "来访者 A：轮椅出行，今天必须到院复诊",
      "来访者 B：独居，需要今天取药",
      "药品允许志愿者持单代取",
    ],
    choices: [
      choice(
        "split-resources",
        "车辆送 A 复诊，志愿者替 B 取药",
        "两项资源分别解决不可替代的需求。",
        true,
        100,
      ),
      choice(
        "vehicle-for-b",
        "车辆送 B 取药，让 A 改天复诊",
        "完成了取药，但耽误了今天必须进行的复诊。",
        false,
        35,
      ),
      choice(
        "both-to-a",
        "车辆和志愿者都安排给 A",
        "A 获得重复帮助，B 的需求没有被处理。",
        false,
        42,
      ),
    ],
    hint: "先找出哪项需求必须本人到场，哪项需求可以由别人代办。",
  },
  {
    levelId: "S",
    itemId: "S-04",
    doorIndex: 3,
    spaceName: "公共组织空间",
    clusterName: "公共组织职业簇",
    roles: ["街道工作人员", "工会干部", "共青团干部", "机关工作人员"],
    ability: "判断优先级并协调多人事务",
    taskName: "安排社区事务处理顺序",
    taskSummary: "服务台同时收到三条消息。选择最合理的处理顺序。",
    instruction:
      "先处理可能影响人身安全的紧急事项，再处理有时间节点的协助，最后处理可以稍后修正的信息问题。",
    observationDimensions: ["优先级判断", "公共沟通", "多人协调"],
    accent: "#78a968",
    board: "community",
    sceneLabel: "社区调度 / 同时到达 3 条消息",
    sceneTitle: "需要在 30 秒内确定响应顺序",
    sceneFacts: [
      "A：电梯困人，已按下紧急呼叫",
      "B：独居住户 20 分钟后需要接送",
      "C：公告栏日期写错，需要更正",
    ],
    choices: [
      choice(
        "safety-time-info",
        "电梯救援 → 联系接送 → 更正公告",
        "先保安全，再守住时间节点，最后处理可延后的事项。",
        true,
        100,
      ),
      choice(
        "notice-first",
        "更正公告 → 联系接送 → 电梯救援",
        "先做了容易完成的事，却延误了紧急安全问题。",
        false,
        10,
      ),
      choice(
        "transport-first",
        "联系接送 → 电梯救援 → 更正公告",
        "考虑了时间节点，但人身安全事件仍应最先响应。",
        false,
        65,
      ),
    ],
    hint: "先比较后果：哪件事晚一分钟就可能带来最大的风险？",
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
  levelId: "S";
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

export const RECORD_STORAGE_KEY = "seeking-light.s-career-records.v1";
export const SESSION_STORAGE_KEY = "seeking-light.s-anonymous-session.v1";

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
    recordId: randomId("s-test"),
    anonymousSessionId: sessionId,
    levelId: "S",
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
