import { describe, expect, it } from "vitest";
import { creativeTests } from "./a-demo/career-tests";
import { routineTests } from "./c-demo/career-tests";
import { decisionTests as enterpriseTests } from "./e-demo/career-tests";
import { analysisTests } from "./i-demo/career-tests";
import { decisionTests as socialTests } from "./s-demo/career-tests";
import { neutralChoiceNote, presentedChoices } from "./career-presentation";

describe("career test presentation", () => {
  it("balances correct answers across all three visible positions", () => {
    const tests = [
      ...analysisTests,
      ...routineTests,
      ...creativeTests,
      ...socialTests,
      ...enterpriseTests,
    ];
    const positions = tests.map((test) =>
      presentedChoices(test.itemId, test.choices).findIndex(
        (choice) => choice.correct,
      ),
    );
    const counts = [0, 1, 2].map(
      (position) => positions.filter((value) => value === position).length,
    );
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    expect(new Set(positions)).toEqual(new Set([0, 1, 2]));
  });

  it("uses neutral helper copy while retaining experiment measurements", () => {
    expect(neutralChoiceNote("S-02", "明显评价文字")).not.toContain(
      "明显评价文字",
    );
    expect(neutralChoiceNote("I-02", "酸碱值 +1.5；温度 +8°C。")).toBe(
      "酸碱值 +1.5；温度 +8°C。",
    );
  });
});
