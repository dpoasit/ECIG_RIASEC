import { describe, expect, it } from "vitest";
import { LEVEL_ORDER } from "./progress";
import {
  beginJourneyRun,
  markJourneyLevelCompleted,
  markJourneyLevelStarted,
  readJourneyRunRecords,
} from "./run-record";

class MemoryStorage implements Storage {
  private values = new Map<string, string>();
  get length() {
    return this.values.size;
  }
  clear() {
    this.values.clear();
  }
  getItem(key: string) {
    return this.values.get(key) ?? null;
  }
  key(index: number) {
    return [...this.values.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.values.delete(key);
  }
  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
}

describe("anonymous journey run records", () => {
  it("creates one complete six-level record without identity fields", () => {
    const storage = new MemoryStorage();
    beginJourneyRun(storage, "journey-test", "full", "R", 1000);
    for (const [index, level] of LEVEL_ORDER.entries()) {
      markJourneyLevelStarted(storage, "journey-test", level, 2000 + index);
      markJourneyLevelCompleted(storage, "journey-test", level, 3000 + index);
    }
    const [record] = readJourneyRunRecords(storage);
    expect(record.levels).toHaveLength(6);
    expect(record.levels.every((level) => level.completedAt)).toBe(true);
    expect(record.completedAt).not.toBeNull();
    expect(record).not.toHaveProperty("name");
    expect(record).not.toHaveProperty("email");
    expect(record).not.toHaveProperty("account");
  });

  it("keeps an abandoned run incomplete and scopes replay to one level", () => {
    const storage = new MemoryStorage();
    beginJourneyRun(storage, "partial", "full", "R", 1000);
    markJourneyLevelCompleted(storage, "partial", "R", 2000);
    beginJourneyRun(storage, "replay", "level_replay", "A", 3000);
    markJourneyLevelCompleted(storage, "replay", "A", 4000);
    const [partial, replay] = readJourneyRunRecords(storage);
    expect(partial.completedAt).toBeNull();
    expect(replay.levels.map((level) => level.levelId)).toEqual(["A"]);
    expect(replay.completedAt).not.toBeNull();
  });
});
