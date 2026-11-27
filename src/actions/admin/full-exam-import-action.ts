"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/session";
import {
  AccountDatabaseUnavailableError,
  isTransientDatabaseError,
  logAccountDatabaseFailure,
  readAccountDatabase,
} from "@/lib/auth/account-database";
import type { ExamSectionQuestionCreateManyInput } from "@/generated/prisma/models/ExamSectionQuestion";
import type { QuestionCreateManyInput } from "@/generated/prisma/models/Question";
import type { QuestionOptionCreateManyInput } from "@/generated/prisma/models/QuestionOption";
import {
  getPracticeExamValidationErrors,
  TOEFL_PRACTICE_SECTIONS,
} from "@/services/exams/toefl-blueprint";
import {
  fingerprintStoredQuestion,
  removeDuplicateImportedQuestions,
} from "@/services/exams/exam-question-deduplication";
import { buildFullExamPracticeCopies } from "@/services/exams/full-exam-practice-copies";
import { fullExamImportSchema } from "@/lib/validation/full-exam-import";

const MAX_EXAM_JSON_SIZE = 4 * 1024 * 1024;

function getMappedId(map: Map<string, string>, ref: string, label: string) {
  const id = map.get(ref);
  if (!id) throw new Error(`Missing ${label} reference: ${ref}`);
  return id;
}

function formatIssuePath(path: PropertyKey[]) {
  return path.reduce<string>((label, part) => {
    if (typeof part === "number") return `${label}[${part + 1}]`;
    return label ? `${label}.${String(part)}` : String(part);
  }, "");
}

export async function importFullExamAction(
  _previousState: { message: string; status: "error" | "success" | null },
  formData: FormData,
): Promise<{ message: string; status: "error" | "success" | null }> {
  await requireAdmin();

  const uploadedFile = formData.get("jsonFile");
  let jsonText: string;
  if (uploadedFile instanceof File && uploadedFile.name) {
    if (!uploadedFile.name.toLowerCase().endsWith(".json")) {
      return { status: "error", message: "Choose a .json file to import." };
    }
    if (uploadedFile.size > MAX_EXAM_JSON_SIZE) {
      return { status: "error", message: "The JSON file must be 4 MB or smaller." };
    }
    jsonText = await uploadedFile.text();
  } else {
    jsonText = String(formData.get("json") ?? "");
    if (new TextEncoder().encode(jsonText).byteLength > MAX_EXAM_JSON_SIZE) {
      return { status: "error", message: "The exam JSON must be 4 MB or smaller." };
    }
  }
  if (!jsonText.trim()) {
    return { status: "error", message: "Choose a .json file or paste the complete exam JSON." };
  }

  let input: unknown;
  try {
    input = JSON.parse(jsonText);
  } catch {
    return { status: "error", message: "The exam JSON is invalid. Upload or paste the complete JSON object and try again." };
  }

  const parsed = fullExamImportSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const issuePath = issue ? formatIssuePath(issue.path) : "";
    return {
      status: "error",
      message: `${issuePath ? `${issuePath}: ` : ""}${issue?.message ?? "The exam JSON does not match the full-exam format."}`,
    };
  }

  const data = parsed.data;
  const practiceOnlyImport = formData.get("practiceOnlyImport") === "true";
  const examValidationErrors = getPracticeExamValidationErrors(data.sections.map((section, index) => ({
    skill: section.skill,
    durationSec: TOEFL_PRACTICE_SECTIONS[index].durationSec,
    position: index + 1,
    questionTypes: section.questions.map((question) => question.questionType),
    questionSkills: section.questions.map(() => section.skill),
  })));
  if (examValidationErrors.length) {
    return { status: "error", message: examValidationErrors.join(" ") };
  }

  let existingQuestions: Parameters<typeof fingerprintStoredQuestion>[0][];
  try {
    existingQuestions = await readAccountDatabase(() => prisma.question.findMany({
      where: { skill: { in: ["READING", "LISTENING", "WRITING", "SPEAKING"] } },
      select: {
        skill: true,
        questionType: true,
        prompt: true,
        instructions: true,
        options: { select: { id: true, text: true, position: true } },
        correctAnswerId: true,
        metadata: true,
        readingPassage: { select: { content: true } },
        listeningScript: { select: { transcript: true } },
      },
    }));
  } catch (error) {
    if (!(error instanceof AccountDatabaseUnavailableError)) throw error;
    return {
      status: "error",
      message: "The question bank could not be checked because the database is unavailable. Nothing was imported; try again shortly.",
    };
  }
  const existingFingerprints = existingQuestions.map(fingerprintStoredQuestion);
  const deduplicated = removeDuplicateImportedQuestions(data, existingFingerprints);

  if (!practiceOnlyImport && deduplicated.duplicateCount > 0) {
    return {
      status: "error",
      message: `Found ${deduplicated.duplicateCount} question${deduplicated.duplicateCount === 1 ? "" : "s"} that already exist in this upload or question bank. No exam was created. To add only new questions to skill practice, select the practice-only option; duplicates will be skipped.`,
    };
  }
  if (practiceOnlyImport && !deduplicated.questionCount) {
    return {
      status: "success",
      message: `No new questions were added. All ${deduplicated.duplicateCount} uploaded questions already exist in the question bank.`,
    };
  }

  const importData = practiceOnlyImport ? deduplicated.exam : data;
  const practiceCopies = practiceOnlyImport ? buildFullExamPracticeCopies(importData) : null;

  try {
    await prisma.$transaction(async (tx) => {
      if (practiceCopies) {
        await tx.readingPassage.createMany({ data: practiceCopies.passages });
        await tx.listeningScript.createMany({ data: practiceCopies.scripts });
        await tx.question.createMany({ data: practiceCopies.questions });
        if (practiceCopies.options.length) {
          await tx.questionOption.createMany({ data: practiceCopies.options });
        }
        return;
      }

      const passageIds = new Map(data.readingPassages.map((passage) => [passage.ref, randomUUID()]));
      const scriptIds = new Map(data.listeningScripts.map((script) => [script.ref, randomUUID()]));
      const blueprint = await tx.examBlueprint.upsert({
        where: { version: "2026-v1" },
        create: {
          name: "TOEFL iBT 2026",
          version: "2026-v1",
          description: "Independent TOEFL-format practice blueprint; not an official ETS test.",
          configuration: {
            sections: TOEFL_PRACTICE_SECTIONS,
            estimatedScoreScale: "unofficial",
          },
        },
        update: {
          configuration: {
            sections: TOEFL_PRACTICE_SECTIONS,
            estimatedScoreScale: "unofficial",
          },
        },
      });

      const lastExam = await tx.exam.findFirst({
        orderBy: { sequence: "desc" },
        select: { sequence: true },
      });
      const exam = await tx.exam.create({
        data: {
          title: data.title,
          description: data.description || "Original independent TOEFL-format practice exam. Not an official ETS examination.",
          sequence: (lastExam?.sequence ?? 0) + 1,
          blueprintId: blueprint.id,
        },
      });

      const examSections = TOEFL_PRACTICE_SECTIONS.map((section, index) => ({
        id: randomUUID(),
        examId: exam.id,
        title: section.title,
        skill: section.skill,
        durationSec: section.durationSec,
        position: index + 1,
        instructions: `Complete the ${section.title.toLowerCase()} tasks within the section timer.`,
      }));
      await tx.examSection.createMany({ data: examSections });
      await tx.readingPassage.createMany({
        data: data.readingPassages.map((passage) => ({
          id: getMappedId(passageIds, passage.ref, "reading passage"),
          title: passage.title,
          content: passage.content,
          wordCount: passage.content.split(/\s+/).length,
        })),
      });
      await tx.listeningScript.createMany({
        data: data.listeningScripts.map((script) => ({
          id: getMappedId(scriptIds, script.ref, "listening script"),
          title: script.title,
          transcript: script.transcript,
          durationSec: script.durationSec,
        })),
      });

      const sectionIds = new Map(examSections.map((section) => [section.skill, section.id]));
      const questions: QuestionCreateManyInput[] = [];
      const options: QuestionOptionCreateManyInput[] = [];
      const sectionQuestions: ExamSectionQuestionCreateManyInput[] = [];

      for (const section of data.sections) {
        const sectionId = sectionIds.get(section.skill);
        if (!sectionId) throw new Error(`The ${section.skill} exam section was not created.`);

        for (const [index, item] of section.questions.entries()) {
          const questionId = randomUUID();
          let correctAnswerId: string | null = null;
          const questionOptions = item.options ?? [];
          questionOptions.forEach((option, optionIndex) => {
            const optionId = randomUUID();
            options.push({
              id: optionId,
              questionId,
              text: option.text,
              position: optionIndex + 1,
            });
            if (item.correctOptionPosition === optionIndex + 1) correctAnswerId = optionId;
          });

          questions.push({
            id: questionId,
            prompt: item.prompt,
            instructions: item.instructions ?? null,
            skill: section.skill,
            questionType: item.questionType,
            scope: "EXAM_ONLY",
            difficulty: item.difficulty,
            explanation: item.explanation ?? null,
            correctAnswerId,
            metadata: item.metadata,
            readingPassageId: item.readingPassageRef
              ? getMappedId(passageIds, item.readingPassageRef, "reading passage")
              : null,
            listeningScriptId: item.listeningScriptRef
              ? getMappedId(scriptIds, item.listeningScriptRef, "listening script")
              : null,
          });
          sectionQuestions.push({
            sectionId,
            questionId,
            position: index + 1,
          });
        }
      }

      await tx.question.createMany({ data: questions });
      if (options.length) await tx.questionOption.createMany({ data: options });
      await tx.examSectionQuestion.createMany({ data: sectionQuestions });
    }, { maxWait: 10_000, timeout: 120_000 });
  } catch (error) {
    if (!isTransientDatabaseError(error)) throw error;
    logAccountDatabaseFailure(error);
    return {
      status: "error",
      message: "The database connection was interrupted while saving. Check the exam list and skill practices before retrying; the transaction prevents partially saved imports.",
    };
  }

  revalidatePath("/admin/question-bank");
  if (practiceCopies) {
    revalidatePath("/practice/reading");
    revalidatePath("/practice/listening");
    revalidatePath("/practice/writing");
    revalidatePath("/practice/speaking");
    const skippedMessage = deduplicated.duplicateCount
      ? ` Skipped ${deduplicated.duplicateCount} duplicate question${deduplicated.duplicateCount === 1 ? "" : "s"}.`
      : "";
    return {
      status: "success",
      message: `${practiceCopies.questions.length} new questions added to their matching skill practices only. No mock exam was created.${skippedMessage}`,
    };
  }
  revalidatePath("/admin/exams");
  revalidatePath("/exams");
  return { status: "success", message: "Draft exam created successfully." };
}
