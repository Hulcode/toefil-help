import { prisma } from "@/lib/prisma";

export async function getExamProgress(userId: string, examId: string) {
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
  });
  if (!exam) return null;

  const completions = await prisma.learningActivityCompletion.count({
    where: { userId },
  });
  const attempt = await prisma.examAttempt.findFirst({
    where: {
      userId,
      examId,
      status: "SUBMITTED",
    },
    orderBy: { submittedAt: "desc" },
  });

  return {
    minimumScore: exam.minimumScore,
    scoreMet: !exam.minimumScore || (attempt?.estimatedScore ?? 0) >= exam.minimumScore,
    practiceCompletions: completions,
    hasCompletedExam: Boolean(attempt),
  };
}
