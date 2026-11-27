import { prisma } from "@/lib/prisma";
import { recordLearningActivity } from "@/services/gamification/record-learning-activity";
import { normalizeResponse } from "@/services/scoring/normalize-response";

export async function scoreObjectiveAttempt(attemptId: string) {
  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      answers: true,
      exam: { include: { sections: true } },
    },
  });
  if (!attempt) throw new Error("Attempt not found");

  let rawScore = 0;
  let maxScore = 0;
  const sectionScores = new Map<string, { raw: number; max: number }>();

  for (const section of attempt.exam.sections) {
    sectionScores.set(section.id, { raw: 0, max: 0 });
  }

  const sectionQuestions = await prisma.examSectionQuestion.findMany({
    where: { section: { examId: attempt.examId } },
    include: { question: { include: { options: true } } },
  });

  for (const link of sectionQuestions) {
    const question = link.question;
    const metadata = question.metadata && typeof question.metadata === "object"
      ? question.metadata as Record<string, unknown>
      : {};
    const expectedText = typeof metadata.answerKey === "string" ? metadata.answerKey : null;
    const isTextObjective = question.questionType === "COMPLETE_THE_WORDS" || question.questionType === "BUILD_A_SENTENCE";
    if (question.skill === "SPEAKING" || (question.skill === "WRITING" && !isTextObjective)) continue;
    maxScore++;
    const tally = sectionScores.get(link.sectionId) ?? { raw: 0, max: 0 };
    tally.max++;
    const answer = attempt.answers.find((item) => item.questionId === question.id);
    const isCorrect = isTextObjective
      ? Boolean(answer?.answerText && expectedText && normalizeResponse(answer.answerText) === normalizeResponse(expectedText))
      : Boolean(answer?.optionId && answer.optionId === question.correctAnswerId);
    if (isCorrect) {
      rawScore++;
      tally.raw++;
    } else if (answer) {
      await prisma.studentAnswer.update({ where: { id: answer.id }, data: { isCorrect: false } });
    }
    if (answer && isCorrect) {
      await prisma.studentAnswer.update({ where: { id: answer.id }, data: { isCorrect: true } });
    }
    sectionScores.set(link.sectionId, tally);
  }

  await prisma.$transaction(async (tx) => {
    await tx.examAttempt.update({
      where: { id: attemptId },
      data: {
        status: "SUBMITTED",
        submittedAt: new Date(),
        estimatedScore: maxScore ? Math.round((rawScore / maxScore) * 120) : null,
      },
    });
    for (const [sectionId, result] of sectionScores.entries()) {
      await tx.sectionResult.upsert({
        where: { attemptId_sectionId: { attemptId, sectionId } },
        create: {
          attemptId,
          sectionId,
          rawScore: result.raw,
          maxScore: result.max,
          estimatedScore: result.max
            ? Math.round((result.raw / result.max) * 30)
            : null,
        },
        update: {
          rawScore: result.raw,
          maxScore: result.max,
          estimatedScore: result.max
            ? Math.round((result.raw / result.max) * 30)
            : null,
        },
      });
    }
    await recordLearningActivity(tx, {
      userId: attempt.userId,
      type: "MOCK_EXAM",
      referenceId: attempt.examId,
      score: rawScore,
      maxScore,
    });
  });

  return { rawScore, maxScore };
}
