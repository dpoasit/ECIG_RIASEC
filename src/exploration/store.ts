import {
  newSession,
  emitAssessmentEvent,
  EVENT_NAMES,
  type Session,
  stamp,
} from "./model";
import { spaces, TYPES } from "./config";
import {queueExperiment} from './local-experiment';
const ACTIVE='seeking-light.exploration.active-session';
export const KEY = "seeking-light.exploration.v1";
export function readSession(storage: Storage = localStorage): Session | null {
  try {
    const active=typeof sessionStorage!=='undefined' && storage===localStorage ? sessionStorage.getItem(ACTIVE) : null;
    const s = JSON.parse((active?storage.getItem(KEY+'.'+active):storage.getItem(KEY)) ?? "null");
    if (
      !s ||
      s.schemaVersion !== 1 ||
      typeof s.sessionId !== "string" ||
      !Number.isFinite(Date.parse(s.startedAt)) ||
      !Array.isArray(s.attempts) ||
      !Array.isArray(s.ratings) ||
      !Array.isArray(s.events)
    )
      return null;
    s.attempts = s.attempts.filter(
      (a: Session["attempts"][number]) =>
        a &&
        a.sessionId === s.sessionId &&
        spaces.some(
          (c) => c.spaceId === a.spaceId && c.careerType === a.careerType,
        ) &&
        typeof a.attemptId === "string" &&
        Number.isFinite(Date.parse(a.startedAt)) &&
        (!a.endReason ||
          ["completed", "timeout", "abandoned", "interrupted"].includes(
            a.endReason,
          )) &&
        Number.isFinite(a.activeDurationMs) &&
        a.activeDurationMs >= 0 &&
        a.activeDurationMs <= 30000 &&
        [null, 0, 1, 2, 3].includes(a.taskScore),
    );
    s.ratings = s.ratings.filter(
      (r: Session["ratings"][number]) =>
        r &&
        r.sessionId === s.sessionId &&
        Number.isFinite(Date.parse(r.submittedAt)) &&
        spaces.some(
          (c) => c.spaceId === r.spaceId && c.careerType === r.careerType,
        ) &&
        [null, 1, 2, 3, 4, 5].includes(r.value),
    );
    const seen = new Set();
    s.events = s.events.filter(
      (e: Session["events"][number]) =>
        e &&
        e.sessionId === s.sessionId &&
        typeof e.eventId === "string" &&
        !seen.has(e.eventId) &&
        seen.add(e.eventId) &&
        (EVENT_NAMES as readonly string[]).includes(e.name) &&
        Number.isFinite(Date.parse(e.timestamp)) &&
        typeof e.source === "string" &&
        (!e.spaceId || spaces.some((c) => c.spaceId === e.spaceId)) &&
        (!e.careerType || TYPES.includes(e.careerType)),
    );
    if (s.currentLevel && !TYPES.includes(s.currentLevel))
      delete s.currentLevel;
    if(!active && typeof sessionStorage!=='undefined' && storage===localStorage) {
      sessionStorage.setItem(ACTIVE,s.sessionId);
      storage.setItem(KEY+'.'+s.sessionId,JSON.stringify(s));
    }
    return s;
  } catch {
    return null;
  }
}
export function saveSession(s: Session, storage: Storage = localStorage) {
  s.lastUpdatedAt = stamp();
  storage.setItem(KEY, JSON.stringify(s));
  if(typeof window!=='undefined' && storage===localStorage) {
    storage.setItem(KEY+'.'+s.sessionId,JSON.stringify(s));
    queueExperiment(s);
  }
}
export function startSession(sessionId?: string) {
  const s = newSession(sessionId);
  if(typeof sessionStorage!=='undefined') sessionStorage.setItem(ACTIVE,s.sessionId);
  emitAssessmentEvent(s, "assessment_session_started", {
    props: { version: 1 },
  });
  saveSession(s);
  return s;
}
export function currentSession() {
  return readSession() ?? startSession();
}
export function clearCurrentSession() {
  const s=readSession();
  if(s) localStorage.removeItem(KEY+'.'+s.sessionId);
  localStorage.removeItem(KEY);
  sessionStorage.removeItem(ACTIVE);
  document.querySelector('#experiment-save-status')?.remove();
  // Experiment files and pending disk writes are deliberately retained.
}
export function recoverSession() {
  const s = currentSession();
  for (const a of s.attempts)
    if (!a.endReason) {
      a.endReason = "interrupted";
      a.endedAt = stamp();
      a.taskScore = null;
      emitAssessmentEvent(s, "task_abandoned", {
        attemptId: a.attemptId,
        spaceId: a.spaceId,
        careerType: a.careerType,
        props: { reason: "interrupted" },
      });
    }
  saveSession(s);
  return s;
}
