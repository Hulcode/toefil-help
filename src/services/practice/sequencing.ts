export const PRACTICE_PASS_PERCENTAGE = 50;

export function isPassingScore(score: number | null | undefined, maxScore: number | null | undefined) {
  return typeof score === "number" &&
    typeof maxScore === "number" &&
    maxScore > 0 &&
    score / maxScore >= PRACTICE_PASS_PERCENTAGE / 100;
}

export function isPassingSectionResults(results: Array<{ rawScore: number; maxScore: number }>) {
  const score = results.reduce((total, result) => total + result.rawScore, 0);
  const maxScore = results.reduce((total, result) => total + result.maxScore, 0);
  return isPassingScore(score, maxScore);
}

export function getPassedSequenceIds(
  attempts: Array<{ sequenceId: string; score: number | null; maxScore: number | null }>,
) {
  return new Set(attempts
    .filter((attempt) => isPassingScore(attempt.score, attempt.maxScore))
    .map((attempt) => attempt.sequenceId));
}

export function getLockedSequenceIds(sequenceIds: string[], completedIds: Iterable<string>) {
  const completed = new Set(completedIds);
  return new Set(sequenceIds.filter((_, index) =>
    index > 0 && !completed.has(sequenceIds[index - 1]),
  ));
}
