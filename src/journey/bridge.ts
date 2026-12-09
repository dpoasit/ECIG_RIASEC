import type { JourneyLevel } from "./progress";
import { spaces } from "../exploration/config";
import {
  recoverSession,
  currentSession,
  saveSession,
} from "../exploration/store";
import { emitAssessmentEvent } from "../exploration/model";

export function enterAssessmentZone(level: JourneyLevel) {
  const s = recoverSession();
  s.currentLevel = level;
  emitAssessmentEvent(s, "career_zone_entered", {
    careerType: level,
    source: "scene-entry",
  });
  saveSession(s);
}
let exposedSession = "";
export function exposeAssessmentPortals(level: JourneyLevel, visible: boolean) {
  if (!visible) return;
  const s = currentSession();
  if (exposedSession === s.sessionId) return;
  exposedSession = s.sessionId;
  if (
    !s.events.some(
      (e) => e.name === "portal_options_exposed" && e.careerType === level,
    )
  ) {
    emitAssessmentEvent(s, "portal_options_exposed", {
      careerType: level,
      source: "scene-overview",
      props: {
        choiceSetId: `${level}:portals`,
        optionCount: spaces.filter((x) => x.careerType === level).length,
      },
    });
    for (const config of spaces.filter((x) => x.careerType === level))
      emitAssessmentEvent(s, "optional_opportunity_exposed", {
        careerType: level,
        spaceId: config.spaceId,
        source: "scene-overview",
        props: { opportunityId: config.spaceId },
      });
    saveSession(s);
  }
}

// Observe only accepted discrete mechanism transitions, never player coordinates or frames.
const priorMechanisms = new Map<string, string | number | boolean | null>();
export function observeZoneMechanisms(
  level: JourneyLevel,
  state: Record<string, string | number | boolean | null>,
) {
  for (const [moduleId, value] of Object.entries(state)) {
    const key = `${level}:${moduleId}`;
    const previous = priorMechanisms.get(key);
    priorMechanisms.set(key, value);
    if (previous === undefined || previous === value) continue;
    const s = currentSession();
    emitAssessmentEvent(s, "task_action", {
      careerType: level,
      source: "scene-mechanism",
      props: {
        actionKind: "mechanism_transition",
        moduleId,
        before: previous,
        after: value,
        result: "accepted",
      },
    });
    saveSession(s);
  }
}

let announced = false;

export function announceLevelComplete(level: JourneyLevel, completed: boolean) {
  if (
    announced ||
    !completed ||
    new URLSearchParams(location.search).get("journey") !== "1" ||
    window.parent === window
  )
    return;
  announced = true;
  window.parent.postMessage(
    { type: "seeking-light:level-complete", level },
    location.origin,
  );
}
