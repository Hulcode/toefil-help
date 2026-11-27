export const PRACTICE_RUBRICS = {
  speaking: [
    {
      id: "task_response",
      name: "Task response and accuracy",
      description: "Relevance and completeness of an interview answer, or fidelity to the target sentence in a repeat task.",
    },
    {
      id: "delivery",
      name: "Intelligibility and delivery",
      description: "How understandable the speech is, including articulation, pacing, and fluency. Do not penalize accent by itself.",
    },
    {
      id: "language_control",
      name: "Language control",
      description: "Grammar and word choice in generated answers; accurate words and forms in repeat tasks.",
    },
  ],
  writing: [
    {
      id: "task_fulfillment",
      name: "Task fulfillment and development",
      description: "Whether the response addresses the prompt and develops the required ideas; for sentence building, preserves the intended meaning.",
    },
    {
      id: "organization",
      name: "Organization and cohesion",
      description: "Logical sequence and connections between ideas; for sentence building, judge word order and sentence structure.",
    },
    {
      id: "language_use",
      name: "Language use",
      description: "Grammar, vocabulary, spelling, and punctuation appropriate to the task.",
    },
  ],
} as const;

export type PracticeRubricSkill = keyof typeof PRACTICE_RUBRICS;

export const PRACTICE_SCORE_ANCHORS = [
  { score: 0, label: "No scorable response", description: "Blank, unrelated, or too little evidence to assess." },
  { score: 1, label: "Limited", description: "Attempts the task, but major omissions or problems make meaning difficult to follow." },
  { score: 2, label: "Developing", description: "Communicates some of the task, but coverage or control is uneven and issues are noticeable." },
  { score: 3, label: "Effective", description: "Completes the task clearly with generally appropriate control; remaining issues do not block meaning." },
  { score: 4, label: "Strong", description: "Completes the task clearly and fully with strong control and very few issues." },
] as const;

export type PracticeCriterionScores = Record<string, number>;

export function parseCriterionScores(
  formData: FormData,
  skill: PracticeRubricSkill,
): PracticeCriterionScores {
  const scores: PracticeCriterionScores = {};
  for (const criterion of PRACTICE_RUBRICS[skill]) {
    const value = formData.get(`criterion_${criterion.id}`);
    if (typeof value !== "string" || !/^[0-4]$/.test(value)) {
      throw new Error(`Choose a 0–4 score for ${criterion.name}.`);
    }
    scores[criterion.id] = Number(value);
  }
  return scores;
}

export function getOverallPracticeScore(
  scores: PracticeCriterionScores,
  skill: PracticeRubricSkill,
): number {
  const criteria = PRACTICE_RUBRICS[skill];
  const values = criteria.map(({ id }) => scores[id]);
  if (values.some((score) => !Number.isInteger(score) || score < 0 || score > 4)) {
    throw new Error("Every rubric criterion must have a score from 0 to 4.");
  }
  return Math.round(values.reduce((sum, score) => sum + score, 0) / values.length);
}

export function readCriterionScores(
  value: unknown,
  skill: PracticeRubricSkill,
): PracticeCriterionScores | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const scores: PracticeCriterionScores = {};
  for (const { id } of PRACTICE_RUBRICS[skill]) {
    const score = Reflect.get(value, id);
    if (!Number.isInteger(score) || score < 0 || score > 4) return null;
    scores[id] = score;
  }
  return scores;
}
