export type CareerOption = {
  id: string;
  label: string;
  detail: string;
  correct: boolean;
  quality: number;
};

export type CareerStep = {
  id: string;
  title: string;
  pieceLabel: string;
  prompt: string;
  visual: string;
  hint: string;
  options: CareerOption[];
};

export type CareerTestDefinition = {
  levelId: "R";
  itemId: `R-${string}`;
  doorId: string;
  spaceName: string;
  clusterName: string;
  roles: string[];
  ability: string;
  taskName: string;
  taskSummary: string;
  observationDimensions: string[];
  accent: string;
  interaction: "drag" | "control";
  steps: CareerStep[];
};

const option = (
  id: string,
  label: string,
  detail: string,
  correct: boolean,
  quality: number,
): CareerOption => ({ id, label, detail, correct, quality });

export const careerTests: CareerTestDefinition[] = [
  {
    levelId: "R",
    itemId: "R-01",
    doorId: "machine",
    spaceName: "机械维修空间",
    clusterName: "机械维修职业簇",
    roles: ["飞机机械师", "汽车修理工", "电工"],
    ability: "看懂故障并动手修好",
    taskName: "修好故障设备",
    taskSummary:
      "设备上有三处故障。看清每处提示，把合适的维修部件放到对应位置。",
    observationDimensions: ["定位速度", "操作准确率", "主动修复策略"],
    accent: "#e38843",
    interaction: "drag",
    steps: [
      {
        id: "power",
        title: "电源接触不良",
        pieceLabel: "新的电源触点",
        prompt: "电源接口有烧焦痕迹，指示灯时亮时灭。把新的触点放到接口上。",
        visual: "⚡  ·  ▣  ·  !",
        hint: "烧焦和闪烁说明接口接触不良，需要断电后更换触点。",
        options: [
          option(
            "replace-contact",
            "断电后更换触点",
            "先断开电源，再换上新的触点。",
            true,
            100,
          ),
          option(
            "restart",
            "直接重启控制器",
            "可能短暂恢复，但没有排除硬件故障。",
            false,
            45,
          ),
          option(
            "tighten-shell",
            "拧紧外壳固定螺栓",
            "外壳稳定，但未处理焦痕来源。",
            false,
            20,
          ),
        ],
      },
      {
        id: "drive",
        title: "齿轮损坏",
        pieceLabel: "新的传动齿轮",
        prompt: "机器每转一圈就会卡住，齿轮边缘已经缺了一块。把新齿轮放进去。",
        visual: "⚙  ↻  ⚙",
        hint: "每转一圈都在同一位置卡住，通常是齿轮局部损坏。",
        options: [
          option(
            "replace-gear",
            "停机并换上新齿轮",
            "更换缺齿零件，让传动恢复顺畅。",
            true,
            100,
          ),
          option(
            "add-oil",
            "仅补充润滑油",
            "能减小摩擦，但无法修复缺损。",
            false,
            55,
          ),
          option(
            "increase-speed",
            "提高转速越过卡点",
            "会扩大机械损伤。",
            false,
            0,
          ),
        ],
      },
      {
        id: "cooling",
        title: "冷却管不回流",
        pieceLabel: "清堵阀门组件",
        prompt: "冷却管越来越热，而且液体没有流回来。把清堵阀门放到管路上。",
        visual: "▤  ↑  ◌",
        hint: "液体不回流时，先检查阀门和管路是否堵住。",
        options: [
          option(
            "clear-valve",
            "停机并疏通阀门",
            "先恢复液体循环，再重新启动设备。",
            true,
            100,
          ),
          option(
            "add-coolant",
            "继续加入冷却液",
            "液量增加，但堵塞仍然存在。",
            false,
            50,
          ),
          option(
            "ignore-alarm",
            "屏蔽温度警报",
            "失去保护且没有解决过热。",
            false,
            0,
          ),
        ],
      },
    ],
  },
  {
    levelId: "R",
    itemId: "R-02",
    doorId: "wood",
    spaceName: "工程建造空间",
    clusterName: "工程建造职业簇",
    roles: ["木匠", "测量工程师"],
    ability: "看懂尺寸并搭稳结构",
    taskName: "补全工程结构",
    taskSummary:
      "看清高度、长度和晃动提示，把三种部件放到缺口处，让结构尺寸正确并保持稳定。",
    observationDimensions: ["空间关系判断", "结构调整", "实际操作倾向"],
    accent: "#e3b35f",
    interaction: "drag",
    steps: [
      {
        id: "span",
        title: "补上中间承重梁",
        pieceLabel: "三角承重架",
        prompt: "两边支点相隔 6 格，中间还要承重。把三角承重架放到中间缺口。",
        visual: "▉ ─ ─ △ ─ ─ ▉",
        hint: "三角结构可以把中间的重量分散到两边。",
        options: [
          option(
            "truss",
            "两端固定 + 中央三角桁架",
            "跨距匹配且能把载荷分散到两端。",
            true,
            100,
          ),
          option(
            "beam",
            "单根长梁直接跨越",
            "尺寸足够，但中部挠度较大。",
            false,
            65,
          ),
          option("offset", "支撑柱偏向一侧", "载荷路径不对称。", false, 25),
        ],
      },
      {
        id: "height",
        title: "把平台升到四格高",
        pieceLabel: "两段等高立柱",
        prompt: "平台需要升到 4 格高。把两段等高立柱放到竖直缺口。",
        visual: "│ 1  │ 2  │ 3  →  4",
        hint: "总高度要刚好 4 格，并且连接处越少越稳。",
        options: [
          option(
            "two-two",
            "2 格 + 2 格并做连接加固",
            "达到目标高度且接缝可控。",
            true,
            100,
          ),
          option(
            "one-three",
            "1 格 + 3 格，不加连接件",
            "高度正确，但连接处稳定性不足。",
            false,
            70,
          ),
          option("three-two", "3 格 + 2 格", "结构超过目标高度。", false, 20),
        ],
      },
      {
        id: "brace",
        title: "让塔架不再摇晃",
        pieceLabel: "交叉斜撑",
        prompt: "塔架正在左右摇晃。把交叉斜撑放进空的方框。",
        visual: "│     │   ⇆",
        hint: "斜撑会把容易变形的方框分成稳定的三角形。",
        options: [
          option(
            "diagonal",
            "在框架对角线加入斜撑",
            "形成三角受力路径。",
            true,
            100,
          ),
          option(
            "top",
            "只在顶部增加水平梁",
            "能加强顶部，但侧向刚度提升有限。",
            false,
            55,
          ),
          option(
            "ornament",
            "在底部增加无连接配重",
            "没有形成有效连接。",
            false,
            15,
          ),
        ],
      },
    ],
  },
  {
    levelId: "R",
    itemId: "R-03",
    doorId: "quality",
    spaceName: "自然作业空间",
    clusterName: "自然作业职业簇",
    roles: ["野生动物专家", "园艺师"],
    ability: "观察环境并选对工具",
    taskName: "处理三处环境问题",
    taskSummary: "观察幼苗、折断枝条和动物通道，把合适工具放到需要处理的位置。",
    observationDimensions: ["环境观察", "工具选择", "实际问题解决"],
    accent: "#7ca66a",
    interaction: "drag",
    steps: [
      {
        id: "seedling",
        title: "给缺水幼苗补水",
        pieceLabel: "低速滴灌头",
        prompt: "幼苗叶片下垂，泥土已经干裂。把滴灌头放到幼苗根部。",
        visual: "⌇  🌱  ◌",
        hint: "幼苗缺水时，应缓慢浇到根部，避免水流冲坏土壤。",
        options: [
          option(
            "drip",
            "使用滴灌缓慢补水",
            "让水分进入根区且不冲坏土壤。",
            true,
            100,
          ),
          option(
            "sprayer",
            "对叶面喷少量水雾",
            "只能短暂缓解，根区仍然缺水。",
            false,
            60,
          ),
          option(
            "fertilizer",
            "立即增加高浓度肥料",
            "干旱状态下可能进一步伤根。",
            false,
            10,
          ),
        ],
      },
      {
        id: "branch",
        title: "修剪折断枝条",
        pieceLabel: "已消毒修枝剪",
        prompt: "枝条已经折裂并垂下来。把已消毒的修枝剪放到断裂处。",
        visual: "Y  ╱  ✂",
        hint: "整齐剪掉折断部分，可以避免裂口继续扩大。",
        options: [
          option(
            "prune",
            "用消毒剪具在合适位置修剪",
            "去除破损部分并降低感染风险。",
            true,
            100,
          ),
          option(
            "tape",
            "只用胶带缠住裂口",
            "可能暂时固定，但破损组织仍在。",
            false,
            55,
          ),
          option("pull", "直接徒手扯下枝条", "会造成更大的撕裂伤。", false, 5),
        ],
      },
      {
        id: "animal",
        title: "保护动物通道",
        pieceLabel: "动物引导围栏",
        prompt: "道路边出现很多动物足迹。把引导围栏放到动物经过的位置。",
        visual: "🐾  ║  ⇢",
        hint: "保留安全通道比直接驱赶更合适。",
        options: [
          option(
            "corridor",
            "设置缓冲区和临时引导通道",
            "降低车辆干扰并保留动物通行路径。",
            true,
            100,
          ),
          option(
            "light",
            "增加强光持续照射",
            "便于观察，但可能增加干扰。",
            false,
            35,
          ),
          option(
            "chase",
            "立即驱赶到未知区域",
            "无法保证后续安全。",
            false,
            10,
          ),
        ],
      },
    ],
  },
  {
    levelId: "R",
    itemId: "R-04",
    doorId: "logistics",
    spaceName: "交通通信空间",
    clusterName: "交通通信职业簇",
    roles: ["无线电报务员", "长途公共汽车司机", "火车司机"],
    ability: "读懂信号并安全操作",
    taskName: "处理三条线路情况",
    taskSummary: "看清黄灯、文字通知和道路障碍，把正确操作放到对应情况上。",
    observationDimensions: ["反应稳定性", "操作控制", "按反馈调整"],
    accent: "#4f9fba",
    interaction: "drag",
    steps: [
      {
        id: "signal",
        title: "黄灯：前方情况不明",
        pieceLabel: "减速并确认信号",
        prompt: "前方亮起黄灯，而且还不清楚下一段线路是否安全。",
        visual: "● 黄  ───  ?",
        hint: "看到黄灯应先减速，并做好停车准备。",
        options: [
          option(
            "slow",
            "减速并确认下一信号",
            "保持可控速度并继续获取信息。",
            true,
            100,
          ),
          option(
            "go",
            "保持速度直接通过",
            "没有为未知区间预留制动距离。",
            false,
            20,
          ),
          option("reverse", "立即高速倒车", "会引入新的线路风险。", false, 0),
        ],
      },
      {
        id: "radio",
        title: "语音不清：文字要求 B 点停车",
        pieceLabel: "在 B 点停车确认",
        prompt: "语音通知听不清，但文字通知明确要求在 B 点停车等待。",
        visual: "⌁  B  ▣",
        hint: "信息不一致时，优先执行清楚、可以确认且更安全的通知。",
        options: [
          option(
            "hold",
            "在 B 点停车并回传确认",
            "执行可核验指令并建立通信闭环。",
            true,
            100,
          ),
          option(
            "guess",
            "根据残缺语音继续前进",
            "依赖无法确认的信息。",
            false,
            25,
          ),
          option("silence", "关闭通信设备", "失去后续调度反馈。", false, 0),
        ],
      },
      {
        id: "obstacle",
        title: "前方有障碍",
        pieceLabel: "示警后向左变道",
        prompt: "前方有障碍，左侧车道空闲，后车也保持了安全距离。",
        visual: "→  ▰  ↖",
        hint: "先示警并减速，再平稳变道，让其他车辆知道你的动作。",
        options: [
          option(
            "signal-merge",
            "示警、减速后并入左侧安全区",
            "让周围车辆获得充分反馈。",
            true,
            100,
          ),
          option(
            "swerve",
            "不示警直接急转",
            "虽然避开障碍，但操作不可预期。",
            false,
            40,
          ),
          option("accelerate", "加速从障碍旁挤过", "安全余量不足。", false, 10),
        ],
      },
    ],
  },
];

export const testByDoor = new Map(
  careerTests.map((test) => [test.doorId, test]),
);
export const TEST_DURATION_MS = 30_000;

export type StepAnswer = {
  stepId: string;
  optionId: string;
  correct: boolean;
  quality: number;
  decisionMs: number;
  selectionChanges: number;
  hintUsed: boolean;
};

type Placement = {
  optionId: string;
  quality: number;
  decisionMs: number;
};

export type TestResult = {
  answers: StepAnswer[];
  elapsedMs: number;
  timedOut: boolean;
  totalActions: number;
  hintsUsed: number;
  selectionChanges: number;
  completedSteps: number;
  totalSteps: number;
  correctnessScore: number;
  qualityScore: number;
  strategyScore: number;
  rawScore: number;
};

const round2 = (value: number) => Math.round(value * 100) / 100;
const clampScore = (value: number) => Math.max(0, Math.min(100, value));

export function scoreRun(
  definition: CareerTestDefinition,
  answers: StepAnswer[],
  elapsedMs: number,
  timedOut: boolean,
  totalActions: number,
): TestResult {
  const totalSteps = definition.steps.length;
  const completedSteps = answers.length;
  const hintsUsed = answers.filter((answer) => answer.hintUsed).length;
  const selectionChanges = answers.reduce(
    (sum, answer) => sum + answer.selectionChanges,
    0,
  );
  const correctnessScore = clampScore(
    (answers.filter((answer) => answer.correct).length / totalSteps) * 100,
  );
  const qualityScore = clampScore(
    answers.reduce((sum, answer) => sum + answer.quality, 0) / totalSteps,
  );
  const extraActions = Math.max(0, totalActions - completedSteps);
  const strategyScore = clampScore(
    100 -
      hintsUsed * 15 -
      selectionChanges * 8 -
      extraActions * 3 -
      (timedOut ? 25 : 0),
  );
  const rawScore =
    correctnessScore * 0.5 + qualityScore * 0.3 + strategyScore * 0.2;
  return {
    answers,
    elapsedMs: Math.min(TEST_DURATION_MS, Math.max(0, Math.round(elapsedMs))),
    timedOut,
    totalActions,
    hintsUsed,
    selectionChanges,
    completedSteps,
    totalSteps,
    correctnessScore: round2(correctnessScore),
    qualityScore: round2(qualityScore),
    strategyScore: round2(strategyScore),
    rawScore: round2(rawScore),
  };
}

export class CareerTestRun {
  readonly definition: CareerTestDefinition;
  elapsedMs = 0;
  selectionChanges = 0;
  hintUsed = false;
  totalActions = 0;
  answers: StepAnswer[] = [];
  placements = new Map<string, Placement>();
  finished = false;
  result: TestResult | null = null;
  lastAttemptCorrect: boolean | null = null;

  constructor(definition: CareerTestDefinition) {
    this.definition = definition;
  }

  get currentStep() {
    return (
      this.definition.steps.find((step) => !this.placements.has(step.id)) ??
      null
    );
  }

  get stepIndex() {
    return this.placements.size;
  }

  isComplete(stepId: string) {
    return this.placements.has(stepId);
  }

  placementAt(stepId: string) {
    return this.placements.get(stepId) ?? null;
  }

  targetForPiece(optionId: string) {
    for (const [stepId, placement] of this.placements)
      if (placement.optionId === optionId) return stepId;
    return null;
  }

  get remainingMs() {
    return Math.max(0, TEST_DURATION_MS - this.elapsedMs);
  }

  tick(deltaMs: number) {
    if (this.finished || !Number.isFinite(deltaMs) || deltaMs <= 0) return;
    this.elapsedMs = Math.min(TEST_DURATION_MS, this.elapsedMs + deltaMs);
    if (this.elapsedMs >= TEST_DURATION_MS) this.finish(true);
  }

  attempt(optionId: string, targetStepId: string, placementQuality = 100) {
    const outcome = this.place(optionId, targetStepId, placementQuality);
    if (
      outcome.accepted &&
      this.placements.size === this.definition.steps.length
    )
      this.submit();
    return { ...outcome, finished: this.finished };
  }

  place(optionId: string, targetStepId: string, placementQuality = 100) {
    const sourceStep = this.definition.steps.find((step) =>
      step.options.some((option) => option.id === optionId && option.correct),
    );
    const targetStep = this.definition.steps.find(
      (step) => step.id === targetStepId,
    );
    if (!sourceStep || !targetStep || this.finished)
      return { accepted: false, correct: false, finished: this.finished };
    this.totalActions++;
    const previousTarget = this.targetForPiece(optionId);
    const previousPlacement = this.placements.get(targetStepId);
    if (
      previousTarget === targetStepId &&
      previousPlacement?.optionId === optionId
    )
      return {
        accepted: true,
        correct: sourceStep.id === targetStep.id,
        finished: false,
      };
    if (previousTarget) this.placements.delete(previousTarget);
    if (previousTarget || previousPlacement) this.selectionChanges++;
    this.placements.set(targetStepId, {
      optionId,
      quality: clampScore(placementQuality),
      decisionMs: Math.round(this.elapsedMs),
    });
    const correct = sourceStep.id === targetStep.id;
    this.lastAttemptCorrect = correct;
    return { accepted: true, correct, finished: false };
  }

  remove(targetStepId: string) {
    if (this.finished || !this.placements.has(targetStepId)) return false;
    this.placements.delete(targetStepId);
    this.totalActions++;
    this.selectionChanges++;
    this.lastAttemptCorrect = null;
    return true;
  }

  submit() {
    if (this.finished || this.placements.size < this.definition.steps.length)
      return null;
    return this.finish(false);
  }

  useHint() {
    if (!this.currentStep || this.finished || this.hintUsed) return false;
    this.hintUsed = true;
    this.totalActions++;
    return true;
  }

  finish(timedOut: boolean) {
    if (this.finished) return this.result;
    this.answers = this.definition.steps.flatMap((targetStep, index) => {
      const placement = this.placements.get(targetStep.id);
      if (!placement) return [];
      const sourceStep = this.definition.steps.find((step) =>
        step.options.some(
          (option) => option.correct && option.id === placement.optionId,
        ),
      );
      return [
        {
          stepId: targetStep.id,
          optionId: placement.optionId,
          correct: sourceStep?.id === targetStep.id,
          quality: placement.quality,
          decisionMs: placement.decisionMs,
          selectionChanges: index === 0 ? this.selectionChanges : 0,
          hintUsed: index === 0 ? this.hintUsed : false,
        },
      ];
    });
    this.finished = true;
    this.result = scoreRun(
      this.definition,
      [...this.answers],
      this.elapsedMs,
      timedOut,
      this.totalActions,
    );
    return this.result;
  }
}

export type AnonymousCareerRecord = {
  schemaVersion: 1;
  recordId: string;
  anonymousSessionId: string;
  levelId: "R";
  testItemId: string;
  spaceId: string;
  spaceName: string;
  clusterName: string;
  gameBehaviorMetrics: {
    totalActions: number;
    completedSteps: number;
    totalSteps: number;
    correctSteps: number;
    hintsUsed: number;
    selectionChanges: number;
    averageDecisionMs: number;
    timedOut: boolean;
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
};

export const RECORD_STORAGE_KEY = "seeking-light.r-career-records.v1";
export const SESSION_STORAGE_KEY = "seeking-light.r-anonymous-session.v1";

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
  definition: CareerTestDefinition,
  result: TestResult,
  interestScore: 1 | 2 | 3 | 4 | 5,
  sessionId: string,
): AnonymousCareerRecord {
  const averageDecisionMs = result.answers.length
    ? Math.round(
        result.answers.reduce((sum, answer) => sum + answer.decisionMs, 0) /
          result.answers.length,
      )
    : 0;
  return {
    schemaVersion: 1,
    recordId: randomId("record"),
    anonymousSessionId: sessionId,
    levelId: definition.levelId,
    testItemId: definition.itemId,
    spaceId: definition.doorId,
    spaceName: definition.spaceName,
    clusterName: definition.clusterName,
    gameBehaviorMetrics: {
      totalActions: result.totalActions,
      completedSteps: result.completedSteps,
      totalSteps: result.totalSteps,
      correctSteps: result.answers.filter((answer) => answer.correct).length,
      hintsUsed: result.hintsUsed,
      selectionChanges: result.selectionChanges,
      averageDecisionMs,
      timedOut: result.timedOut,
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
  };
}

export function readAnonymousRecords(
  storage: Storage,
): AnonymousCareerRecord[] {
  try {
    const value = JSON.parse(storage.getItem(RECORD_STORAGE_KEY) ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.filter(
      (record) =>
        record?.schemaVersion === 1 &&
        record.levelId === "R" &&
        typeof record.recordId === "string" &&
        typeof record.testItemId === "string" &&
        Number.isFinite(record.rawScore) &&
        record.standardizedScore === null &&
        Number.isFinite(record.completionTimeMs),
    ) as AnonymousCareerRecord[];
  } catch {
    return [];
  }
}

export function saveAnonymousRecord(
  storage: Storage,
  record: AnonymousCareerRecord,
) {
  const records = readAnonymousRecords(storage);
  records.push(record);
  storage.setItem(RECORD_STORAGE_KEY, JSON.stringify(records));
  return records;
}
