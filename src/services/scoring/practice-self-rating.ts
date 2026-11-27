import type { Prisma } from "@/generated/prisma/client";
import { PRACTICE_SCORE_ANCHORS } from "./practice-rubric";

export function readPracticeSelfRating(metadata: unknown): number | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return null;
  const score = Reflect.get(metadata, "selfRating");
  return Number.isInteger(score) && score >= 0 && score <= 4 ? score : null;
}

export function readPracticeAutoMark(metadata: unknown): boolean | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return null;
  const mark = Reflect.get(metadata, "autoMark");
  return typeof mark === "boolean" ? mark : null;
}

export function mergePracticeSelfRating(
  metadata: unknown,
  score: number,
): Prisma.InputJsonValue {
  const current = metadata && typeof metadata === "object" && !Array.isArray(metadata)
    ? metadata as Prisma.InputJsonObject
    : {};
  return { ...current, selfRating: score };
}

export function getPracticeSelfRatingLabel(score: number): string | null {
  return PRACTICE_SCORE_ANCHORS.find((anchor) => anchor.score === score)?.label ?? null;
}
