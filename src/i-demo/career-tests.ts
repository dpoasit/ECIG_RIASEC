export type AnalysisChoice = {
  id: string;
  label: string;
  detail: string;
  correct: boolean;
  quality: number;
};

export type EvidenceItem = {
  code: string;
  title: string;
  value: string;
  tone?: "signal" | "muted" | "warning";
};

export type AnalysisTestDefinition = {
  levelId: "I";
  itemId: `I-${string}`;
  doorId: string;
  spaceName: string;
  clusterName: string;
  roles: string[];
  ability: string;
  taskName: string;
  taskSummary: string;
  instruction: string;
  observationDimensions: string[];
  accent: string;
  board: "samples" | "experiment" | "sequence" | "observation";
  evidence: EvidenceItem[];
  choices: AnalysisChoice[];
  hint: string;
};

const choice = (
  id: string,
  label: string,
  detail: string,
  correct: boolean,
  quality: number,
): AnalysisChoice => ({ id, label, detail, correct, quality });

export const analysisTests: AnalysisTestDefinition[] = [
  {
    levelId: "I",
    itemId: "I-01",
    doorId: "ecology",
    spaceName: "生命科学空间",
    clusterName: "生命科学职业簇",
    roles: ["生物学家", "动物学家"],
    ability: "观察细节并找出共同特征",
    taskName: "找出同类样本",
    taskSummary: "六个样本中，哪些属于同一类？",
    instruction:
      "目标样本同时具有“环形纹理”和“蓝色荧光”。对照六张样本卡，选择符合两个条件的一组。",
    observationDimensions: ["细节观察", "归纳能力", "探索主动性"],
    accent: "#42a7ff",
    board: "samples",
    evidence: [
      { code: "01", title: "环形纹理", value: "蓝色荧光", tone: "signal" },
      { code: "02", title: "点状纹理", value: "无荧光", tone: "muted" },
      { code: "03", title: "环形纹理", value: "蓝色荧光", tone: "signal" },
      { code: "04", title: "条带纹理", value: "黄色荧光", tone: "warning" },
      { code: "05", title: "环形纹理", value: "蓝色荧光", tone: "signal" },
      { code: "06", title: "点状纹理", value: "无荧光", tone: "muted" },
    ],
    choices: [
      choice("group-135", "样本 01、03、05", "两项特征都一致。", true, 100),
      choice(
        "group-134",
        "样本 01、03、04",
        "纹理相近，但荧光颜色不同。",
        false,
        55,
      ),
      choice(
        "group-246",
        "样本 02、04、06",
        "这组没有共同的纹理与荧光反应。",
        false,
        15,
      ),
    ],
    hint: "先只看纹理筛出环形样本，再核对它们的荧光颜色。",
  },
  {
    levelId: "I",
    itemId: "I-02",
    doorId: "research",
    spaceName: "实验研究空间",
    clusterName: "实验研究职业簇",
    roles: ["医学实验室技术人员", "化学学者"],
    ability: "控制变量并判断实验结果",
    taskName: "把指标调到目标区间",
    taskSummary: "选择一次试剂操作，让酸碱值达标且温度安全。",
    instruction:
      "当前酸碱值为 5.4、温度为 26°C。目标是酸碱值 6.8–7.2，温度低于 42°C。选择最合适的一次操作。",
    observationDimensions: ["因果判断", "步骤推理", "变量控制"],
    accent: "#3f86ff",
    board: "experiment",
    evidence: [
      { code: "当前", title: "酸碱值", value: "5.4", tone: "warning" },
      { code: "当前", title: "温度", value: "26°C", tone: "muted" },
      { code: "目标", title: "酸碱值", value: "6.8–7.2", tone: "signal" },
      { code: "上限", title: "安全温度", value: "＜ 42°C", tone: "signal" },
    ],
    choices: [
      choice(
        "reagent-a",
        "加入 A 试剂并搅拌",
        "酸碱值 +1.5；温度 +8°C。",
        true,
        100,
      ),
      choice(
        "reagent-b",
        "加入 B 试剂并加热",
        "酸碱值 +2.6；温度 +19°C。",
        false,
        25,
      ),
      choice(
        "reagent-c",
        "加入 C 试剂并静置",
        "酸碱值 +0.4；温度 +4°C。",
        false,
        55,
      ),
    ],
    hint: "分别把每个方案的变化量加到当前值上，再同时检查两个目标。",
  },
  {
    levelId: "I",
    itemId: "I-03",
    doorId: "analysis",
    spaceName: "理论计算空间",
    clusterName: "理论计算职业簇",
    roles: ["数学学者", "物理学者"],
    ability: "提取规律并补全缺失结果",
    taskName: "补全规律节点",
    taskSummary: "找出相邻数字的变化规律，补上最后一个节点。",
    instruction:
      "数字依次为 2、4、7、11。每次增加的数也在依次变化。选择第五个数字。",
    observationDimensions: ["规则提取", "推理速度", "抽象求解"],
    accent: "#386dff",
    board: "sequence",
    evidence: [
      { code: "N1", title: "起点", value: "2", tone: "muted" },
      { code: "+2", title: "节点 02", value: "4", tone: "signal" },
      { code: "+3", title: "节点 03", value: "7", tone: "signal" },
      { code: "+4", title: "节点 04", value: "11", tone: "signal" },
      { code: "+?", title: "节点 05", value: "?", tone: "warning" },
    ],
    choices: [
      choice("answer-15", "15", "继续增加 4，变化量没有递增。", false, 60),
      choice(
        "answer-16",
        "16",
        "下一次增加 5，延续 +2、+3、+4 的规律。",
        true,
        100,
      ),
      choice("answer-18", "18", "跳过了相邻变化量。", false, 20),
    ],
    hint: "不要只看数字本身，先写出每一对相邻数字之间的差。",
  },
  {
    levelId: "I",
    itemId: "I-04",
    doorId: "astronomy",
    spaceName: "观测与科学传播空间",
    clusterName: "观测与科学传播职业簇",
    roles: ["气象或天文学者", "人类学者", "科学编辑或作家", "地质学者"],
    ability: "整合多条证据并解释现象",
    taskName: "判断即将发生的天气",
    taskSummary: "把观测图、数据和文字记录合在一起，选择最合理的解释。",
    instruction:
      "观测站连续记录到气压下降、湿度上升、云层增厚。根据三条证据，判断接下来最可能出现的情况。",
    observationDimensions: ["证据整合", "信息筛选", "解释建构"],
    accent: "#28b9d3",
    board: "observation",
    evidence: [
      { code: "P", title: "气压", value: "1012 → 998 hPa", tone: "warning" },
      { code: "H", title: "湿度", value: "58% → 84%", tone: "signal" },
      { code: "C", title: "云层", value: "薄云 → 厚云", tone: "signal" },
      { code: "T", title: "地面记录", value: "风力逐渐增强", tone: "muted" },
    ],
    choices: [
      choice(
        "rain",
        "降雨天气正在接近",
        "三条主要证据共同支持云雨系统靠近。",
        true,
        100,
      ),
      choice(
        "clear",
        "天气将持续晴朗",
        "与气压下降、湿度和云量上升相矛盾。",
        false,
        10,
      ),
      choice(
        "heat",
        "只会出现短时升温",
        "没有证据表明温度是主要变化。",
        false,
        35,
      ),
    ],
    hint: "优先寻找能同时解释气压、湿度和云层变化的结论。",
  },
];

export const analysisTestByDoor = new Map(
  analysisTests.map((test) => [test.doorId, test]),
);

export const TEST_DURATION_MS = 30_000;

export type AnalysisResult = {
  optionId: string | null;
  correct: boolean;
  qualityScore: number;
  correctnessScore: number;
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

export class AnalysisTestRun {
  readonly definition: AnalysisTestDefinition;
  elapsedMs = 0;
  selectedId: string | null = null;
  selectionChanges = 0;
  hintUsed = false;
  totalActions = 0;
  finished = false;
  result: AnalysisResult | null = null;

  constructor(definition: AnalysisTestDefinition) {
    this.definition = definition;
  }

  get remainingMs() {
    return Math.max(0, TEST_DURATION_MS - this.elapsedMs);
  }

  tick(deltaMs: number) {
    if (this.finished || !Number.isFinite(deltaMs) || deltaMs <= 0) return;
    this.elapsedMs = Math.min(TEST_DURATION_MS, this.elapsedMs + deltaMs);
    if (this.elapsedMs >= TEST_DURATION_MS) this.finish(true);
  }

  select(optionId: string) {
    if (
      this.finished ||
      !this.definition.choices.some((item) => item.id === optionId)
    )
      return false;
    if (this.selectedId && this.selectedId !== optionId)
      this.selectionChanges++;
    if (this.selectedId !== optionId) this.totalActions++;
    this.selectedId = optionId;
    return true;
  }

  useHint() {
    if (this.finished || this.hintUsed) return false;
    this.hintUsed = true;
    this.totalActions++;
    return true;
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
        this.selectionChanges * 12 -
        (this.hintUsed ? 20 : 0) -
        (timedOut ? 35 : 0),
    );
    const rawScore =
      correctnessScore * 0.5 + qualityScore * 0.3 + strategyScore * 0.2;
    this.finished = true;
    this.result = {
      optionId: selected?.id ?? null,
      correct: selected?.correct ?? false,
      qualityScore,
      correctnessScore,
      strategyScore,
      rawScore: round2(rawScore),
      elapsedMs: Math.round(this.elapsedMs),
      timedOut,
      selectionChanges: this.selectionChanges,
      hintUsed: this.hintUsed,
      totalActions: this.totalActions,
    };
    return this.result;
  }
}

export type AnonymousAnalysisRecord = {
  schemaVersion: 1;
  recordId: string;
  anonymousSessionId: string;
  levelId: "I";
  testItemId: string;
  spaceId: string;
  spaceName: string;
  clusterName: string;
  gameBehaviorMetrics: {
    selectedOptionId: string | null;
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

export const RECORD_STORAGE_KEY = "seeking-light.i-career-records.v1";
export const SESSION_STORAGE_KEY = "seeking-light.i-anonymous-session.v1";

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
  definition: AnalysisTestDefinition,
  result: AnalysisResult,
  interestScore: 1 | 2 | 3 | 4 | 5,
  sessionId: string,
): AnonymousAnalysisRecord {
  return {
    schemaVersion: 1,
    recordId: randomId("i-test"),
    anonymousSessionId: sessionId,
    levelId: "I",
    testItemId: definition.itemId,
    spaceId: definition.doorId,
    spaceName: definition.spaceName,
    clusterName: definition.clusterName,
    gameBehaviorMetrics: {
      selectedOptionId: result.optionId,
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
    const value = JSON.parse(storage.getItem(RECORD_STORAGE_KEY) ?? "[]");
    return Array.isArray(value) ? (value as AnonymousAnalysisRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveAnonymousRecord(
  storage: Storage,
  record: AnonymousAnalysisRecord,
) {
  const records = [...readAnonymousRecords(storage), record];
  storage.setItem(RECORD_STORAGE_KEY, JSON.stringify(records));
  return records;
}
