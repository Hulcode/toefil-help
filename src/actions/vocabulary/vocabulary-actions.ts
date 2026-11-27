"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/session";
import { scheduleReview } from "@/services/vocabulary/spaced-repetition";
import { recordLearningActivity } from "@/services/gamification/record-learning-activity";

export async function reviewFlashcardAction(formData: FormData) {
  const session = await requireSession();
  const flashcardId = String(formData.get("flashcardId"));
  const quality = Number(formData.get("quality"));
  if (!Number.isInteger(quality) || quality < 0 || quality > 5) throw new Error("Invalid review result");

  const flashcard = await prisma.flashcard.findFirst({
    where: { id: flashcardId, userId: session.sub },
  });
  if (!flashcard) throw new Error("Flashcard not found");

  const schedule = scheduleReview(
    flashcard.repetitions,
    flashcard.easeFactor,
    flashcard.intervalDays,
    quality,
  );

  await prisma.$transaction(async (tx) => {
    await tx.vocabularyReview.create({ data: { flashcardId, quality } });
    await tx.flashcard.update({
      where: { id: flashcardId },
      data: {
        repetitions: schedule.repetitions,
        easeFactor: schedule.easeFactor,
        intervalDays: schedule.intervalDays,
        dueAt: new Date(Date.now() + schedule.intervalDays * 24 * 60 * 60 * 1000),
        lastReviewedAt: new Date(),
      },
    });
    await recordLearningActivity(tx, {
      userId: session.sub,
      type: "VOCABULARY_REVIEW",
      referenceId: "vocabulary-review",
    });
  });
  revalidatePath("/practice/vocabulary");
  revalidatePath("/dashboard");
}
