export const TOEFL_PRACTICE_QUESTION_COUNTS = {
  READING: 50,
  LISTENING: 47,
  WRITING: 12,
  SPEAKING: 11,
} as const;

export const TOEFL_PRACTICE_SECTIONS = [
  {
    skill: "READING",
    title: "Reading",
    durationSec: 29 * 60,
    taskTypes: ["COMPLETE_THE_WORDS", "READ_IN_DAILY_LIFE", "READ_ACADEMIC_PASSAGE"],
  },
  {
    skill: "LISTENING",
    title: "Listening",
    durationSec: 27 * 60,
    taskTypes: ["CHOOSE_A_RESPONSE", "CONVERSATION", "ANNOUNCEMENT", "ACADEMIC_TALK"],
  },
  {
    skill: "WRITING",
    title: "Writing",
    durationSec: 23 * 60,
    taskTypes: ["BUILD_A_SENTENCE", "WRITE_AN_EMAIL", "ACADEMIC_DISCUSSION"],
  },
  {
    skill: "SPEAKING",
    title: "Speaking",
    durationSec: 8 * 60,
    taskTypes: ["LISTEN_AND_REPEAT", "TAKE_AN_INTERVIEW"],
  },
] as const;

export function getSectionDurationLabel(durationSec: number) {
  const minutes = Math.floor(durationSec / 60);
  const seconds = durationSec % 60;
  return seconds ? `${minutes}:${String(seconds).padStart(2, "0")}` : `${minutes} min`;
}

export function getPracticeExamValidationErrors(
  sections: Array<{
    skill: string;
    durationSec: number;
    position: number;
    questionTypes: string[];
    questionSkills?: string[];
  }>,
) {
  const errors: string[] = [];
  if (sections.length !== TOEFL_PRACTICE_SECTIONS.length) {
    return ["The exam must contain exactly four standard sections."];
  }
  for (let index = 0; index < TOEFL_PRACTICE_SECTIONS.length; index++) {
    const expected = TOEFL_PRACTICE_SECTIONS[index];
    const section = sections[index];
    if (
      section.skill !== expected.skill ||
      section.durationSec !== expected.durationSec ||
      section.position !== index + 1
    ) {
      errors.push(`${expected.title} must be in order and use its standard duration.`);
    }
    if (section.questionTypes.length !== TOEFL_PRACTICE_QUESTION_COUNTS[expected.skill]) {
      errors.push(`${expected.title} requires exactly ${TOEFL_PRACTICE_QUESTION_COUNTS[expected.skill]} questions.`);
    }
    if (section.questionSkills?.some((skill) => skill !== expected.skill)) {
      errors.push(`${expected.title} contains a question assigned to the wrong section.`);
    }
    for (const type of expected.taskTypes) {
      if (!section.questionTypes.includes(type)) errors.push(`${expected.title} is missing the ${type} task type.`);
    }
  }
  return errors;
}
