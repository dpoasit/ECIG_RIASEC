export type RoutineChoice = {
  id: string;
  label: string;
  detail: string;
  correct: boolean;
  quality: number;
};

export type RoutineTestDefinition = {
  levelId: "C";
  itemId: `C-${string}`;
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
  board: "ledger" | "registry" | "archive" | "entry";
  sceneLabel: string;
  choices: RoutineChoice[];
  hint: string;
};

const choice = (
  id: string,
  label: string,
  detail: string,
  correct: boolean,
  quality: number,
): RoutineChoice => ({ id, label, detail, correct, quality });

export const routineTests: RoutineTestDefinition[] = [
  {
    levelId: "C",
    itemId: "C-01",
    doorIndex: 0,
    spaceName: "财务核算空间",
    clusterName: "财务核算职业簇",
    roles: ["会计师", "银行出纳员", "成本核算员"],
    ability: "逐项核对数字并准确修正差异",
    taskName: "找出账目里的一处错误",
    taskSummary: "原始凭证和录入账目只有一处不同。找出差异并选择正确修正。",
    instruction:
      "沿着日期、项目和金额逐行比对。点选修正方案后，左侧会标出它影响的字段。",
    observationDimensions: ["准确率", "细节关注", "稳定执行"],
    accent: "#2fc5d3",
    board: "ledger",
    sceneLabel: "账目核对 / 3 条记录",
    choices: [
      choice(
        "fix-date",
        "把运输费日期从 04/18 改为 04/13",
        "项目和金额一致，只有日期录入错误。",
        true,
        100,
      ),
      choice(
        "fix-amount",
        "把维修费金额从 950 改为 590",
        "原始凭证与账目中的维修费都是 950。",
        false,
        20,
      ),
      choice(
        "delete-supply",
        "删除 04/12 的耗材记录",
        "耗材记录三项信息都能与凭证对应。",
        false,
        10,
      ),
    ],
    hint: "不要先算总额，逐行看“日期、项目、金额”哪一格没有对上。",
  },
  {
    levelId: "C",
    itemId: "C-02",
    doorIndex: 1,
    spaceName: "统计登记空间",
    clusterName: "统计登记职业簇",
    roles: ["税收管理员", "统计人员", "人口普查登记员"],
    ability: "按照固定规则分类并补齐数据",
    taskName: "补上缺失的归档编号",
    taskSummary: "编号按“部门—年份—流水号”排列。为新记录选择正确编号和位置。",
    instruction:
      "新记录属于 A 部门，年份为 2026；同组已有 014 和 015。选择能保持分类与顺序一致的方案。",
    observationDimensions: ["规则遵循", "分类速度", "数据一致性"],
    accent: "#32bfd0",
    board: "registry",
    sceneLabel: "登记规则 / 部门—年份—流水号",
    choices: [
      choice(
        "a-2026-016",
        "归入 A / 2026，编号 016",
        "部门和年份一致，并接在 015 后面。",
        true,
        100,
      ),
      choice(
        "b-2026-016",
        "归入 B / 2026，编号 016",
        "流水号连续，但部门分类错误。",
        false,
        45,
      ),
      choice(
        "a-2025-016",
        "归入 A / 2025，编号 016",
        "部门正确，但年份目录不一致。",
        false,
        55,
      ),
    ],
    hint: "先确认部门和年份，再看这一组最后一个流水号。",
  },
  {
    levelId: "C",
    itemId: "C-03",
    doorIndex: 2,
    spaceName: "文书档案空间",
    clusterName: "文书档案职业簇",
    roles: ["秘书", "文书档案管理员", "法庭书记员"],
    ability: "整理文件并保持流程完整",
    taskName: "完成一份采购文件的归档链",
    taskSummary:
      "采购申请已获负责人批准，但还没有登记。选择正确的下一步和归档位置。",
    instruction:
      "文件必须先留下财务登记记录，再进入项目档案。点选一条流程，左侧会预览文件路径。",
    observationDimensions: ["秩序感", "流程意识", "信息整理"],
    accent: "#31b6c6",
    board: "archive",
    sceneLabel: "文件流程 / 采购申请 026",
    choices: [
      choice(
        "register-project",
        "财务登记 → 项目档案 / 采购类",
        "补齐必要记录，再放入对应项目目录。",
        true,
        100,
      ),
      choice(
        "archive-direct",
        "跳过登记 → 直接放入项目档案",
        "目录正确，但审批后的登记环节缺失。",
        false,
        62,
      ),
      choice(
        "personnel-folder",
        "放入人事档案 / 员工资料",
        "文件类型与目录内容不匹配。",
        false,
        15,
      ),
    ],
    hint: "看文件当前状态：已经批准，但“财务登记”栏还是空的。",
  },
  {
    levelId: "C",
    itemId: "C-04",
    doorIndex: 3,
    spaceName: "录入操作空间",
    clusterName: "录入操作职业簇",
    roles: ["计算机操作员", "打字员"],
    ability: "持续准确地录入和校对信息",
    taskName: "校对一条设备记录",
    taskSummary: "根据纸面记录，选择完全一致的录入结果。",
    instruction:
      "设备编号、日期和数量都必须一致。注意编号中的 0 与 2，以及日期顺序。",
    observationDimensions: ["输入准确度", "注意力持续性", "规范操作"],
    accent: "#38c4d3",
    board: "entry",
    sceneLabel: "录入校对 / 设备登记单",
    choices: [
      choice(
        "exact-entry",
        "C-042　2026-09-18　数量 12",
        "编号、日期和数量均与原始记录一致。",
        true,
        100,
      ),
      choice(
        "swapped-code",
        "C-024　2026-09-18　数量 12",
        "日期和数量正确，但编号数字顺序颠倒。",
        false,
        65,
      ),
      choice(
        "wrong-date",
        "C-042　2026-08-19　数量 12",
        "编号和数量正确，但月份与日期都不同。",
        false,
        55,
      ),
    ],
    hint: "把纸面记录分成三段，每确认一段再看下一段。",
  },
];

export const routineTestByDoor = new Map(
  routineTests.map((test) => [test.doorIndex, test]),
);

export const TEST_DURATION_MS = 30_000;

export type RoutineResult = {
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

export class RoutineTestRun {
  readonly definition: RoutineTestDefinition;
  elapsedMs = 0;
  selectedId: string | null = null;
  selectionChanges = 0;
  hintUsed = false;
  totalActions = 0;
  finished = false;
  result: RoutineResult | null = null;

  constructor(definition: RoutineTestDefinition) {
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

export type AnonymousRoutineRecord = {
  schemaVersion: 1;
  recordId: string;
  anonymousSessionId: string;
  levelId: "C";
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

export const RECORD_STORAGE_KEY = "seeking-light.c-career-records.v1";
export const SESSION_STORAGE_KEY = "seeking-light.c-anonymous-session.v1";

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
  definition: RoutineTestDefinition,
  result: RoutineResult,
  interestScore: 1 | 2 | 3 | 4 | 5,
  sessionId: string,
): AnonymousRoutineRecord {
  return {
    schemaVersion: 1,
    recordId: randomId("c-test"),
    anonymousSessionId: sessionId,
    levelId: "C",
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
    return Array.isArray(parsed) ? (parsed as AnonymousRoutineRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveAnonymousRecord(
  storage: Storage,
  record: AnonymousRoutineRecord,
) {
  const records = [...readAnonymousRecords(storage), record];
  storage.setItem(RECORD_STORAGE_KEY, JSON.stringify(records));
  return records;
}
