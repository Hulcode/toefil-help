export function scheduleReview(
  repetitions: number,
  easeFactor: number,
  previousInterval: number,
  quality: number,
) {
  if (quality < 3) {
    return { repetitions: 0, easeFactor: Math.max(1.3, easeFactor - 0.2), intervalDays: 1 };
  }

  let intervalDays: number;
  if (repetitions === 0) intervalDays = 1;
  else if (repetitions === 1) intervalDays = 6;
  else intervalDays = Math.max(1, Math.round(previousInterval * easeFactor));

  const adjustedEase = Math.max(1.3, easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  return {
    repetitions: repetitions + 1,
    easeFactor: adjustedEase,
    intervalDays,
  };
}
