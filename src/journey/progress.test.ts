import { describe, expect, it } from "vitest";
import {
  LEVEL_ORDER,
  markLevelComplete,
  newJourneyProgress,
  nextLevel,
  parseJourneyProgress,
} from "./progress";

describe("journey progress", () => {
  it("uses the approved level sequence", () => {
    expect(LEVEL_ORDER).toEqual(["R", "I", "C", "A", "S", "E"]);
    expect(nextLevel("C")).toBe("A");
    expect(nextLevel("E")).toBeNull();
  });

  it("unlocks level selection only after all six levels", () => {
    let progress = newJourneyProgress();
    for (const level of LEVEL_ORDER.slice(0, 5))
      progress = markLevelComplete(progress, level);
    expect(progress.firstRunComplete).toBe(false);
    expect(progress.currentIndex).toBe(5);
    progress = markLevelComplete(progress, "E");
    expect(progress.firstRunComplete).toBe(true);
    expect(progress.completed).toEqual(LEVEL_ORDER);
  });

  it("repairs malformed saved data without unlocking the map", () => {
    expect(parseJourneyProgress("not json")).toEqual(newJourneyProgress());
    const parsed = parseJourneyProgress(
      JSON.stringify({ completed: ["R", "INVALID", "I"], currentIndex: 99 }),
    );
    expect(parsed.completed).toEqual(["R", "I"]);
    expect(parsed.currentIndex).toBe(2);
    expect(parsed.firstRunComplete).toBe(false);
  });
});
