import { LEVEL_ORDER, type JourneyLevel } from "./progress";

export const JOURNEY_RUN_RECORDS_KEY = "seeking-light.journey-records.v1";

export type JourneyLevelRecord = {
  levelId: JourneyLevel;
  startedAt: string | null;
  completedAt: string | null;
};

export type JourneyRunRecord = {
  schemaVersion: 1;
  anonymousRunId: string;
  mode: "full" | "level_replay";
  startedAt: string;
  completedAt: string | null;
  levels: JourneyLevelRecord[];
};

function timestamp(now: number) {
  return new Date(now).toISOString();
}

export function readJourneyRunRecords(storage: Storage): JourneyRunRecord[] {
  try {
    const value = JSON.parse(storage.getItem(JOURNEY_RUN_RECORDS_KEY) ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.filter(
      (record) =>
        record?.schemaVersion === 1 &&
        typeof record.anonymousRunId === "string" &&
        Array.isArray(record.levels),
    ) as JourneyRunRecord[];
  } catch {
    return [];
  }
}

function writeJourneyRunRecords(storage: Storage, records: JourneyRunRecord[]) {
  storage.setItem(JOURNEY_RUN_RECORDS_KEY, JSON.stringify(records));
}

export function beginJourneyRun(
  storage: Storage,
  anonymousRunId: string,
  mode: JourneyRunRecord["mode"],
  firstLevel: JourneyLevel,
  now = Date.now(),
) {
  const expectedLevels = mode === "full" ? LEVEL_ORDER : [firstLevel];
  const record: JourneyRunRecord = {
    schemaVersion: 1,
    anonymousRunId,
    mode,
    startedAt: timestamp(now),
    completedAt: null,
    levels: expectedLevels.map((levelId) => ({
      levelId,
      startedAt: levelId === firstLevel ? timestamp(now) : null,
      completedAt: null,
    })),
  };
  const records = [...readJourneyRunRecords(storage), record];
  writeJourneyRunRecords(storage, records);
  return record;
}

export function markJourneyLevelStarted(
  storage: Storage,
  anonymousRunId: string,
  levelId: JourneyLevel,
  now = Date.now(),
) {
  const records = readJourneyRunRecords(storage);
  const record = [...records]
    .reverse()
    .find((candidate) => candidate.anonymousRunId === anonymousRunId);
  const level = record?.levels.find(
    (candidate) => candidate.levelId === levelId,
  );
  if (!record || !level || level.startedAt) return record ?? null;
  level.startedAt = timestamp(now);
  writeJourneyRunRecords(storage, records);
  return record;
}

export function markJourneyLevelCompleted(
  storage: Storage,
  anonymousRunId: string,
  levelId: JourneyLevel,
  now = Date.now(),
) {
  const records = readJourneyRunRecords(storage);
  const record = [...records]
    .reverse()
    .find((candidate) => candidate.anonymousRunId === anonymousRunId);
  const level = record?.levels.find(
    (candidate) => candidate.levelId === levelId,
  );
  if (!record || !level) return record ?? null;
  level.startedAt ??= timestamp(now);
  level.completedAt ??= timestamp(now);
  if (record.levels.every((candidate) => candidate.completedAt))
    record.completedAt ??= timestamp(now);
  writeJourneyRunRecords(storage, records);
  return record;
}
