export type OrderedExam = {
  id: string;
  sequence: number;
};

export function moveExamToPosition(
  exams: readonly OrderedExam[],
  examId: string,
  position: number,
): OrderedExam[] {
  if (!Number.isInteger(position) || position < 1 || position > exams.length) {
    throw new Error(`Choose an exam position between 1 and ${exams.length}.`);
  }

  const currentIndex = exams.findIndex((exam) => exam.id === examId);
  if (currentIndex < 0) throw new Error("Exam not found in the current order.");

  const reordered = [...exams];
  const [movedExam] = reordered.splice(currentIndex, 1);
  if (!movedExam) throw new Error("Exam could not be moved.");
  reordered.splice(position - 1, 0, movedExam);
  return reordered.map((exam, index) => ({ ...exam, sequence: index + 1 }));
}
