export const PRACTICE_QUESTIONS_PER_SET = 25;

export function splitPracticeQuestions<T>(questions: T[], setSize = PRACTICE_QUESTIONS_PER_SET): T[][] {
  if (!Number.isInteger(setSize) || setSize < 1) {
    throw new Error("Practice set size must be a positive integer.");
  }
  const sets: T[][] = [];
  for (let index = 0; index < questions.length; index += setSize) {
    sets.push(questions.slice(index, index + setSize));
  }
  return sets;
}
