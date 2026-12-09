import type { Dimension } from "./data";

// Content contract for the forthcoming vertical exploration map. Not enabled
// until the user's map and occupational-space designs are approved.
export type CareerSpace = {
  id: string;
  title: string;
  entrance: { x: number; y: number };
  questionIds: number[];
};
export type RealmLayout = {
  dimension: Dimension;
  worldHeight: number;
  spawn: { x: number; y: number };
  platforms: { x: number; y: number; width: number }[];
  spaces: CareerSpace[];
};
export const mapDesignStatus = "awaiting-approved-blueprint" as const;

// Keep assessment IDs stable when changing geography, dialogue or activities.
// Every realm must still expose all five questions; entrance choice never scores.
export function validateRealmLayout(layout: RealmLayout, expectedIds: number[]) {
  const ids = layout.spaces.flatMap((space) => space.questionIds);
  return layout.spaces.length >= 3 && layout.spaces.length <= 4 &&
    new Set(layout.spaces.map((space) => space.id)).size === layout.spaces.length &&
    new Set(ids).size === ids.length && ids.length === expectedIds.length &&
    expectedIds.every((id) => ids.includes(id));
}
