type MaterialQuestion = {
  id: string;
  passage: { title: string; content: string } | null;
  audioKey?: string | null;
  audioUrl?: string | null;
};

export type ExamQuestionGroup<T extends MaterialQuestion> = {
  key: string;
  passage: MaterialQuestion["passage"];
  audioKey: string | null;
  questions: T[];
};

export function groupQuestionsByMaterial<T extends MaterialQuestion>(questions: T[]): ExamQuestionGroup<T>[] {
  const groups = new Map<string, ExamQuestionGroup<T>>();
  for (const question of questions) {
    const audioKey = question.audioKey ?? question.audioUrl ?? null;
    const key = question.passage
      ? `passage:${question.passage.title}\u0000${question.passage.content}`
      : audioKey
        ? `audio:${audioKey}`
        : `question:${question.id}`;
    const existing = groups.get(key);
    if (existing) {
      existing.questions.push(question);
    } else {
      groups.set(key, { key, passage: question.passage, audioKey, questions: [question] });
    }
  }
  return Array.from(groups.values());
}
