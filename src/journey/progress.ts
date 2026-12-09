export const LEVEL_ORDER = ["R", "I", "C", "A", "S", "E"] as const;
export type JourneyLevel = (typeof LEVEL_ORDER)[number];

export type JourneyProgress = {
  version: 1;
  completed: JourneyLevel[];
  currentIndex: number;
  firstRunComplete: boolean;
};

export const JOURNEY_STORAGE_KEY = "seeking-light.journey.v1";

export function newJourneyProgress(): JourneyProgress {
  return {
    version: 1,
    completed: [],
    currentIndex: 0,
    firstRunComplete: false,
  };
}

export function parseJourneyProgress(raw: string | null): JourneyProgress {
  if (!raw) return newJourneyProgress();
  try {
    const value = JSON.parse(raw) as Partial<JourneyProgress>;
    const completed = LEVEL_ORDER.filter((level) =>
      Array.isArray(value.completed) ? value.completed.includes(level) : false,
    );
    const firstRunComplete =
      value.firstRunComplete === true ||
      completed.length === LEVEL_ORDER.length;
    const requestedIndex = Number.isInteger(value.currentIndex)
      ? Number(value.currentIndex)
      : completed.length;
    const highestUnlockedIndex = Math.min(
      completed.length,
      LEVEL_ORDER.length - 1,
    );
    return {
      version: 1,
      completed,
      currentIndex: firstRunComplete
        ? 0
        : Math.max(0, Math.min(highestUnlockedIndex, requestedIndex)),
      firstRunComplete,
    };
  } catch {
    return newJourneyProgress();
  }
}

export function markLevelComplete(
  progress: JourneyProgress,
  level: JourneyLevel,
): JourneyProgress {
  const completed = LEVEL_ORDER.filter(
    (candidate) =>
      progress.completed.includes(candidate) || candidate === level,
  );
  const firstRunComplete = completed.length === LEVEL_ORDER.length;
  const levelIndex = LEVEL_ORDER.indexOf(level);
  return {
    version: 1,
    completed,
    currentIndex: firstRunComplete
      ? 0
      : Math.min(levelIndex + 1, LEVEL_ORDER.length - 1),
    firstRunComplete,
  };
}

export function isJourneyLevel(value: unknown): value is JourneyLevel {
  return LEVEL_ORDER.includes(value as JourneyLevel);
}

export function nextLevel(level: JourneyLevel) {
  const index = LEVEL_ORDER.indexOf(level);
  return index >= 0 && index < LEVEL_ORDER.length - 1
    ? LEVEL_ORDER[index + 1]
    : null;
}
