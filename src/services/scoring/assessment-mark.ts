export function getAssessmentPercentage(score: number, maxScore: number): number | null {
  if (
    !Number.isInteger(score) ||
    !Number.isInteger(maxScore) ||
    score < 0 ||
    maxScore <= 0 ||
    score > maxScore
  ) {
    return null;
  }
  return Math.round((score / maxScore) * 100);
}
