"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/session";
import {
  getOverallPracticeScore,
  parseCriterionScores,
} from "@/services/scoring/practice-rubric";

type SubmissionType = "speaking" | "writing";

function readSubmissionIdentity(formData: FormData) {
  const type = String(formData.get("type") ?? "");
  const submissionId = String(formData.get("submissionId") ?? "");
  if (type !== "speaking" && type !== "writing") throw new Error("Choose a valid submission type.");
  if (!submissionId) throw new Error("Submission ID is required.");
  return { type: type as SubmissionType, submissionId };
}

export async function markSubmissionInReviewAction(formData: FormData) {
  await requireAdmin();
  const { type, submissionId } = readSubmissionIdentity(formData);
  await prisma.$transaction(async (tx) => {
    const submission = type === "speaking"
      ? await tx.speakingSubmission.findUnique({ where: { id: submissionId }, select: { status: true } })
      : await tx.writingSubmission.findUnique({ where: { id: submissionId }, select: { status: true } });
    if (!submission) throw new Error("Submission not found.");
    if (submission.status === "IN_REVIEW") return;
    if (submission.status !== "PENDING") throw new Error("This submission is no longer waiting for review.");
    const updated = type === "speaking"
      ? await tx.speakingSubmission.updateMany({
        where: { id: submissionId, status: "PENDING" },
        data: { status: "IN_REVIEW" },
      })
      : await tx.writingSubmission.updateMany({
        where: { id: submissionId, status: "PENDING" },
        data: { status: "IN_REVIEW" },
      });
    if (updated.count !== 1) throw new Error("This submission changed while being assigned for review.");
  }, { isolationLevel: "Serializable" });
  revalidatePath("/admin/submissions");
  revalidatePath("/practice/feedback");
}

export async function returnSubmissionForRevisionAction(formData: FormData) {
  await requireAdmin();
  const { type, submissionId } = readSubmissionIdentity(formData);
  const note = String(formData.get("note") ?? "").trim();
  if (!note || note.length > 5000) {
    throw new Error("A revision note is required and must be 5,000 characters or fewer.");
  }

  await prisma.$transaction(async (tx) => {
    const submission = type === "speaking"
      ? await tx.speakingSubmission.findUnique({
        where: { id: submissionId },
        select: { userId: true, status: true },
      })
      : await tx.writingSubmission.findUnique({
        where: { id: submissionId },
        select: { userId: true, status: true },
      });
    if (!submission || (submission.status !== "PENDING" && submission.status !== "IN_REVIEW")) {
      throw new Error("This submission is no longer awaiting review.");
    }
    const updated = type === "speaking"
      ? await tx.speakingSubmission.updateMany({
        where: { id: submissionId, status: { in: ["PENDING", "IN_REVIEW"] } },
        data: { status: "RETURNED", revisionNote: note },
      })
      : await tx.writingSubmission.updateMany({
        where: { id: submissionId, status: { in: ["PENDING", "IN_REVIEW"] } },
        data: { status: "RETURNED", revisionNote: note },
      });
    if (updated.count !== 1) throw new Error("This submission changed while it was being returned.");
    await tx.notification.create({
      data: {
        userId: submission.userId,
        type: "EVALUATION",
        title: "Revision requested",
        message: "Your instructor returned a response with notes for revision.",
        link: "/practice/feedback",
      },
    });
  }, { isolationLevel: "Serializable" });

  revalidatePath("/admin/submissions");
  revalidatePath("/practice/feedback");
}

export async function evaluateSubmissionAction(formData: FormData) {
  const evaluator = await requireAdmin();
  const { type, submissionId } = readSubmissionIdentity(formData);
  const feedback = String(formData.get("feedback") ?? "").trim();
  const correctionsText = String(formData.get("corrections") ?? "");
  const corrections = correctionsText.split("\n").map((line) => line.trim()).filter(Boolean);

  const criterionScores = parseCriterionScores(formData, type);
  const score = getOverallPracticeScore(criterionScores, type);
  if (!feedback || feedback.length > 5000) {
    throw new Error("Feedback is required and must be 5,000 characters or fewer.");
  }
  if (correctionsText.length > 10_000 || corrections.length > 20 || corrections.some((item) => item.length > 500)) {
    throw new Error("Provide no more than 20 corrections, each 500 characters or fewer.");
  }

  await prisma.$transaction(async (tx) => {
    const submission = type === "speaking"
      ? await tx.speakingSubmission.findUnique({
          where: { id: submissionId },
          select: { id: true, userId: true, status: true },
        })
      : await tx.writingSubmission.findUnique({
          where: { id: submissionId },
          select: { id: true, userId: true, status: true },
        });
    if (!submission || (submission.status !== "PENDING" && submission.status !== "IN_REVIEW")) {
      throw new Error("This submission is no longer awaiting review.");
    }

    await tx.evaluation.create({
      data: {
        evaluatorId: evaluator.sub,
        speakingSubmissionId: type === "speaking" ? submissionId : null,
        writingSubmissionId: type === "writing" ? submissionId : null,
        score,
        criterionScores,
        feedback,
        corrections,
      },
    });

    if (type === "speaking") {
      await tx.speakingSubmission.update({
        where: { id: submissionId },
        data: { status: "REVIEWED" },
      });
    } else {
      await tx.writingSubmission.update({
        where: { id: submissionId },
        data: { status: "REVIEWED" },
      });
    }

    await tx.notification.create({
      data: {
        userId: submission.userId,
        type: "EVALUATION",
        title: "Instructor feedback is ready",
        message: "Your speaking or writing submission has been reviewed.",
        link: "/practice/feedback",
      },
    });
  }, { isolationLevel: "Serializable" });

  revalidatePath("/admin/submissions");
  revalidatePath("/practice/feedback");
}
