import { careerTests } from "../r-demo/career-tests";
import { analysisTests } from "../i-demo/career-tests";
import { routineTests } from "../c-demo/career-tests";
import { creativeTests } from "../a-demo/career-tests";
import { decisionTests as socialTests } from "../s-demo/career-tests";
import { decisionTests as enterpriseTests } from "../e-demo/career-tests";

export const TYPES = ["R", "I", "C", "A", "S", "E"] as const;
export type RIASEC = (typeof TYPES)[number];
export const definitions = [
  ...careerTests,
  ...analysisTests,
  ...routineTests,
  ...creativeTests,
  ...socialTests,
  ...enterpriseTests,
];
// itemId is already globally unique; local doorId/doorIndex remains the scene reference.
export const spaces = definitions.map((d) => ({
  spaceId: d.itemId,
  careerType: d.levelId as RIASEC,
  displayName: d.spaceName,
  sceneRef: "doorId" in d ? d.doorId : String(d.doorIndex),
  taskTimeLimitSec: 30,
  performanceRubricId: `${d.itemId}:objective-v1`,
  accent: d.accent,
}));
export const rules = {
  minimumSpaces: 2,
  minimumTypes: 3,
  tieThreshold: 0.25,
  highInterest: 4,
  lowInterest: 3,
  lowPerformance: 50,
  highPerformance: 66,
  maximumEvents: 4000,
};
export function validateConfig(config = spaces) {
  const ids = new Set<string>();
  for (const s of config) {
    if (
      ids.has(s.spaceId) ||
      !TYPES.includes(s.careerType) ||
      !Number.isFinite(s.taskTimeLimitSec) ||
      s.taskTimeLimitSec <= 0
    )
      throw new Error("Invalid space configuration");
    ids.add(s.spaceId);
  }
}
validateConfig();
