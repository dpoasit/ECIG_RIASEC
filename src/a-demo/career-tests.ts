export type CreativeChoice = {
  id: string;
  label: string;
  detail: string;
  correct: boolean;
  quality: number;
};

export type CreativeTestDefinition = {
  levelId: "A";
  itemId: `A-${string}`;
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
  board: "melody" | "painting" | "story" | "photography";
  choices: CreativeChoice[];
  hint: string;
};

const choice = (
  id: string,
  label: string,
  detail: string,
  correct: boolean,
  quality: number,
): CreativeChoice => ({ id, label, detail, correct, quality });

export const creativeTests: CreativeTestDefinition[] = [
  {
    levelId: "A",
    itemId: "A-01",
    doorIndex: 0,
    spaceName: "音乐空间",
    clusterName: "音乐职业簇",
    roles: ["乐队指挥", "演奏家", "歌唱家", "作曲家"],
    ability: "感受节奏并补全声音段落",
    taskName: "补上旋律中断的一拍",
    taskSummary: "听懂画面里的节奏规律，为空拍选择合适的节奏块。",
    instruction:
      "前半段是“短、短、长”，后半段已经出现两个短拍。点选一个节奏块放进发光空位，让两段节奏呼应。",
    observationDimensions: ["节奏敏感度", "声音选择", "表达倾向"],
    accent: "#f0d35f",
    board: "melody",
    choices: [
      choice("long-note", "长拍", "补成“短、短、长”的完整重复。", true, 100),
      choice(
        "short-note",
        "短拍",
        "节奏可以继续，但没有形成前后呼应。",
        false,
        65,
      ),
      choice(
        "rest-note",
        "停顿",
        "中断感更强，不符合当前旋律的延续方向。",
        false,
        30,
      ),
    ],
    hint: "把前半段和后半段分开看：后半段缺少的是第三拍。",
  },
  {
    levelId: "A",
    itemId: "A-02",
    doorIndex: 1,
    spaceName: "绘画空间",
    clusterName: "绘画职业簇",
    roles: ["画家", "书法家"],
    ability: "调整画面重心与视觉关系",
    taskName: "让画面重新获得平衡",
    taskSummary: "根据“向光而行”的主题，调整主体位置，使视线和留白形成方向感。",
    instruction:
      "机器人面向左侧光源。点选一种位置方案，画面会立即预览；选择能给行进方向留下空间的构图。",
    observationDimensions: ["构图判断", "视觉平衡", "个性化选择"],
    accent: "#f0b84f",
    board: "painting",
    choices: [
      choice(
        "subject-right",
        "主体移到右侧三分线",
        "左侧留白承接视线，主题方向清楚。",
        true,
        100,
      ),
      choice(
        "subject-center",
        "主体保持画面正中",
        "画面稳定，但行进方向的空间较弱。",
        false,
        72,
      ),
      choice(
        "subject-left",
        "主体贴近左侧光源",
        "主体与视线前方挤在一起。",
        false,
        35,
      ),
    ],
    hint: "角色看向哪一边，就在那一边多留一些空间。",
  },
  {
    levelId: "A",
    itemId: "A-03",
    doorIndex: 2,
    spaceName: "文字空间",
    clusterName: "文字职业簇",
    roles: ["作家", "记者"],
    ability: "组织信息并保持叙事连贯",
    taskName: "补上故事中间的一段",
    taskSummary: "在故事转折处补入一张段落卡，让事件和情绪自然衔接。",
    instruction:
      "前文写到停电后有人点亮手电，后文是列车驶入站台。点选最适合放在中间的段落卡。",
    observationDimensions: ["信息取舍", "叙事结构", "表达选择"],
    accent: "#e7c97a",
    board: "story",
    choices: [
      choice(
        "signal",
        "远处传来鸣笛，人群安静下来。",
        "承接等待情绪，也为列车出现做好铺垫。",
        true,
        100,
      ),
      choice(
        "breakfast",
        "清晨，她在厨房准备早餐。",
        "句子完整，但时间和场景突然改变。",
        false,
        20,
      ),
      choice(
        "rain",
        "雨仍在下，站台反射着微光。",
        "延续氛围，但对列车到来缺少推进。",
        false,
        68,
      ),
    ],
    hint: "中间段既要接住“等待”，也要为“列车到来”提供信号。",
  },
  {
    levelId: "A",
    itemId: "A-04",
    doorIndex: 3,
    spaceName: "摄影与影像空间",
    clusterName: "摄影与影像职业簇",
    roles: ["摄影家", "电影电视演员"],
    ability: "观察镜头并表达画面主题",
    taskName: "完成一张离别主题构图",
    taskSummary: "移动人物在取景框中的位置，选出最能表现“离开”的一帧。",
    instruction:
      "人物面向左侧远处的车站出口。点选取景位置，让人物视线前方保留空间，同时避开画面边缘。",
    observationDimensions: ["视觉敏感度", "瞬间判断", "画面表达"],
    accent: "#ffd65c",
    board: "photography",
    choices: [
      choice(
        "frame-right",
        "人物位于右侧三分线",
        "视线前方留有空间，环境也能参与叙事。",
        true,
        100,
      ),
      choice(
        "frame-center",
        "人物位于画面中央",
        "主体明确，但环境方向感较弱。",
        false,
        75,
      ),
      choice(
        "frame-left",
        "人物紧贴画面左边",
        "视线被边缘截断，画面显得拥挤。",
        false,
        30,
      ),
    ],
    hint: "让人物站在视线方向的反侧，给他正在看的地方留出空间。",
  },
];

export const creativeTestByDoor = new Map(
  creativeTests.map((test) => [test.doorIndex, test]),
);

export const TEST_DURATION_MS = 30_000;

export type CreativeResult = {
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
  audioPreviews: number;
  totalActions: number;
};

const round2 = (value: number) => Math.round(value * 100) / 100;
const clamp = (value: number) => Math.max(0, Math.min(100, value));

export class CreativeTestRun {
  readonly definition: CreativeTestDefinition;
  elapsedMs = 0;
  selectedId: string | null = null;
  selectionChanges = 0;
  hintUsed = false;
  audioPreviews = 0;
  totalActions = 0;
  finished = false;
  result: CreativeResult | null = null;

  constructor(definition: CreativeTestDefinition) {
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

  previewAudio() {
    if (this.finished) return false;
    this.audioPreviews++;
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
      audioPreviews: this.audioPreviews,
      totalActions: this.totalActions,
    };
    return this.result;
  }
}

export type AnonymousCreativeRecord = {
  schemaVersion: 1;
  recordId: string;
  anonymousSessionId: string;
  levelId: "A";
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
    audioPreviews: number;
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

export const RECORD_STORAGE_KEY = "seeking-light.a-career-records.v1";
export const SESSION_STORAGE_KEY = "seeking-light.a-anonymous-session.v1";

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
  definition: CreativeTestDefinition,
  result: CreativeResult,
  interestScore: 1 | 2 | 3 | 4 | 5,
  sessionId: string,
): AnonymousCreativeRecord {
  return {
    schemaVersion: 1,
    recordId: randomId("a-test"),
    anonymousSessionId: sessionId,
    levelId: "A",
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
      audioPreviews: result.audioPreviews,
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
    return Array.isArray(parsed) ? (parsed as AnonymousCreativeRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveAnonymousRecord(
  storage: Storage,
  record: AnonymousCreativeRecord,
) {
  const records = [...readAnonymousRecords(storage), record];
  storage.setItem(RECORD_STORAGE_KEY, JSON.stringify(records));
  return records;
}
