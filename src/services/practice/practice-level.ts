export type PracticeSkill = "READING" | "LISTENING";
export type PracticeDifficulty = "EASY" | "MEDIUM" | "HARD";

export function getPracticeAnswerKey(metadata: unknown): string | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return null;
  return "answerKey" in metadata && typeof metadata.answerKey === "string"
    ? metadata.answerKey
    : null;
}

export function getPracticeLevel(
  skill: PracticeSkill,
  questionType: string,
  prompt: string,
  difficulty: PracticeDifficulty,
): PracticeDifficulty {
  if (difficulty !== "MEDIUM") return difficulty;

  if (skill === "READING") {
    if (questionType === "COMPLETE_THE_WORDS" || questionType === "READ_IN_DAILY_LIFE") {
      return "EASY";
    }
    if (questionType === "READ_ACADEMIC_PASSAGE" && /\b(infer\w*|organize\w*|author|purpose)\b/i.test(prompt)) {
      return "HARD";
    }
  }

  if (skill === "LISTENING") {
    if (questionType === "CHOOSE_A_RESPONSE") return "EASY";
    if (questionType === "ACADEMIC_TALK") return "HARD";
  }

  return "MEDIUM";
}
