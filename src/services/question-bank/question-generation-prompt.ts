export const questionTasks = [
  { skill: "READING", value: "COMPLETE_THE_WORDS", label: "Complete the Words" },
  { skill: "READING", value: "READ_IN_DAILY_LIFE", label: "Read in Daily Life" },
  { skill: "READING", value: "READ_ACADEMIC_PASSAGE", label: "Read an Academic Passage" },
  { skill: "LISTENING", value: "CHOOSE_A_RESPONSE", label: "Choose a Response" },
  { skill: "LISTENING", value: "CONVERSATION", label: "Conversation" },
  { skill: "LISTENING", value: "ANNOUNCEMENT", label: "Announcement" },
  { skill: "LISTENING", value: "ACADEMIC_TALK", label: "Academic Talk" },
  { skill: "SPEAKING", value: "LISTEN_AND_REPEAT", label: "Listen and Repeat" },
  { skill: "SPEAKING", value: "TAKE_AN_INTERVIEW", label: "Take an Interview" },
  { skill: "WRITING", value: "BUILD_A_SENTENCE", label: "Build a Sentence" },
  { skill: "WRITING", value: "WRITE_AN_EMAIL", label: "Write an Email" },
  { skill: "WRITING", value: "ACADEMIC_DISCUSSION", label: "Academic Discussion" },
] as const;

export type PromptSkill = (typeof questionTasks)[number]["skill"];
export type PromptQuestionType = (typeof questionTasks)[number]["value"];
export type PromptDifficulty = "EASY" | "MEDIUM" | "HARD";

export function buildQuestionGenerationPrompt({
  skill,
  questionType,
  difficulty,
  count,
}: {
  skill: PromptSkill;
  questionType: PromptQuestionType;
  difficulty: PromptDifficulty;
  count: number;
}) {
  if (!Number.isInteger(count) || count < 1 || count > 50) {
    throw new Error("Generate between 1 and 50 questions per prompt.");
  }

  const task = questionTasks.find((item) => item.skill === skill && item.value === questionType);
  if (!task) throw new Error("The selected task type does not match the skill.");

  const answerRules = skill === "READING" || skill === "LISTENING"
    ? `For every question, include exactly four options in this form: "options":[{"text":"..."},{"text":"..."},{"text":"..."},{"text":"..."}]. Include "correctOptionPosition" as an integer from 1 to 4, and ensure it identifies the only correct option. Include a short "explanation".`
    : `Do not include "options" or "correctOptionPosition" for these open-response questions. Include a short "explanation" only when it provides useful self-review guidance.`;

  return `Create exactly ${count} original TOEFL practice question(s).
Skill: ${skill}
Task type: ${questionType} (${task.label})
Difficulty: ${difficulty}

Return ONLY one valid JSON object, with no Markdown fences or commentary, in this exact shape:
{
  "questions": [
    {
      "prompt": "Question text",
      "skill": "${skill}",
      "questionType": "${questionType}",
      "difficulty": "${difficulty}"${skill === "READING" || skill === "LISTENING" ? `,
      "explanation": "Why the correct answer is correct",
      "options": [{"text":"Option A"},{"text":"Option B"},{"text":"Option C"},{"text":"Option D"}],
      "correctOptionPosition": 1` : `,
      "explanation": "Optional self-review guidance"`}
    }
  ]
}

Rules:
- Return exactly ${count} question objects and use the exact enum values shown above.
- Use only these JSON fields: prompt, skill, questionType, difficulty, explanation, options, correctOptionPosition.
- ${answerRules}
- Make prompts, answer choices, and explanations original, clear, accurate, and appropriate for the selected difficulty.
- Do not add passage, audio, transcript, or instruction fields. This importer does not create or attach those assets; questions that need them require separate admin setup.
- Do not invent sources, licensing details, or answer keys.`;
}
