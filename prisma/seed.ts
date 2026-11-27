import "dotenv/config";
import { existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "../src/generated/prisma/client";
import {
  getPracticeExamValidationErrors,
  TOEFL_PRACTICE_SECTIONS,
} from "../src/services/exams/toefl-blueprint";
import {
  audioItems,
  expectedQuestionCounts,
  getPracticeContentValidationErrors,
  practiceQuestions,
  readingPassages,
} from "../src/services/exams/toefl-practice-content";
import {
  practicePoolPassages,
  practicePoolQuestions,
  practicePoolScripts,
} from "../src/services/practice/practice-pool-content";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not configured");

const schema = new URL(connectionString).searchParams.get("schema") ?? undefined;
const adapter = new PrismaPg(
  { connectionString, connectionTimeoutMillis: 10_000 },
  { schema },
);
const prisma = new PrismaClient({ adapter });
const examId = "toefl-2026-practice-1";
const audioDirectory = resolve(process.cwd(), "public", "audio", "toefl-practice");
const publishSeedExam = process.env.SEED_PUBLISH_EXAM === "true";

async function seedOriginalPracticeExam() {
  const validationErrors = getPracticeContentValidationErrors();
  if (validationErrors.length) {
    throw new Error(`Practice exam content validation failed:\n${validationErrors.join("\n")}`);
  }

  const configuration = {
    sections: TOEFL_PRACTICE_SECTIONS,
    questionCounts: expectedQuestionCounts,
    estimatedScoreScale: "unofficial",
    originalContent: true,
  } as unknown as Prisma.InputJsonValue;
  const blueprint = await prisma.examBlueprint.upsert({
    where: { version: "2026-v1" },
    create: {
      name: "TOEFL iBT 2026 Independent Practice",
      version: "2026-v1",
      description: "Original independent practice blueprint; not an official ETS test.",
      configuration,
    },
    update: { configuration },
  });

  for (const passage of readingPassages) {
    await prisma.readingPassage.upsert({
      where: { id: passage.id },
      create: {
        ...passage,
        wordCount: passage.content.split(/\s+/).length,
        source: "Original independent practice content",
      },
      update: {
        title: passage.title,
        content: passage.content,
        wordCount: passage.content.split(/\s+/).length,
      },
    });
  }

  const scriptIds = new Map<string, string>();
  for (const audio of audioItems) {
    const filePath = resolve(audioDirectory, `${audio.id}.wav`);
    if (!existsSync(filePath)) throw new Error(`Required exam audio is missing: ${filePath}`);
    const publicId = `toefl-practice/${audio.id}`;
    const secureUrl = `/audio/toefl-practice/${audio.id}.wav`;
    const asset = await prisma.mediaAsset.upsert({
      where: { publicId },
      create: {
        publicId,
        url: secureUrl,
        secureUrl,
        resourceType: "audio",
        format: "wav",
        bytes: statSync(filePath).size,
        isPrivate: false,
      },
      update: {
        url: secureUrl,
        secureUrl,
        resourceType: "audio",
        format: "wav",
        bytes: statSync(filePath).size,
      },
    });
    const transcript = audio.segments.map((segment) => `${segment.speaker}: ${segment.text}`).join("\n");
    const durationSec = Math.max(
      1,
      Math.ceil(audio.segments.reduce((count, segment) => count + segment.text.split(/\s+/).length, 0) / 2.4),
    );
    const script = await prisma.listeningScript.upsert({
      where: { id: audio.id },
      create: { id: audio.id, title: audio.title, transcript, durationSec, mediaAssetId: asset.id },
      update: { title: audio.title, transcript, durationSec, mediaAssetId: asset.id },
    });
    scriptIds.set(audio.id, script.id);
  }

  const existingExam = await prisma.exam.findUnique({ where: { id: examId }, select: { sequence: true } });
  const lastExam = existingExam
    ? null
    : await prisma.exam.findFirst({ orderBy: { sequence: "desc" }, select: { sequence: true } });
  const exam = await prisma.exam.upsert({
    where: { id: examId },
    create: {
      id: examId,
      title: "TOEFL 2026 Practice Test 1",
      description: "Original four-section practice test. Independent educational material; not an official ETS examination.",
      sequence: (lastExam?.sequence ?? 0) + 1,
      blueprintId: blueprint.id,
      ...(publishSeedExam ? { status: "PUBLISHED" as const, publishedAt: new Date() } : {}),
    },
    update: {
      title: "TOEFL 2026 Practice Test 1",
      description: "Original four-section practice test. Independent educational material; not an official ETS examination.",
      ...(publishSeedExam ? { status: "PUBLISHED" as const, publishedAt: new Date() } : {}),
    },
  });

  const sectionIds = new Map<string, string>();
  for (let index = 0; index < TOEFL_PRACTICE_SECTIONS.length; index++) {
    const section = TOEFL_PRACTICE_SECTIONS[index];
    const id = `${exam.id}-${section.skill.toLowerCase()}`;
    const created = await prisma.examSection.upsert({
      where: { id },
      create: {
        id,
        examId: exam.id,
        skill: section.skill,
        title: section.title,
        durationSec: section.durationSec,
        position: index + 1,
        instructions: `Complete the ${section.title.toLowerCase()} tasks within the section timer. The section locks when time expires.`,
      },
      update: {
        skill: section.skill,
        title: section.title,
        durationSec: section.durationSec,
        position: index + 1,
      },
    });
    sectionIds.set(section.skill, created.id);
  }

  const sectionQuestionPositions = new Map<string, number>();
  for (const question of practiceQuestions) {
    const questionId = question.id;
    const correctAnswerId = question.correctOptionIndex === undefined
      ? null
      : `${questionId}-opt-${question.correctOptionIndex + 1}`;
    const listeningScriptId = question.audioId ? scriptIds.get(question.audioId) : undefined;
    if (question.audioId && !listeningScriptId) throw new Error(`Missing listening script for ${question.id}.`);
    await prisma.question.upsert({
      where: { id: questionId },
      create: {
        id: questionId,
        prompt: question.prompt,
        instructions: question.instructions,
        skill: question.skill,
        questionType: question.questionType,
        scope: "EXAM_ONLY",
        difficulty: "MEDIUM",
        explanation: question.explanation,
        correctAnswerId,
        metadata: question.metadata as Prisma.InputJsonValue,
        readingPassageId: question.passageId ?? null,
        listeningScriptId: listeningScriptId ?? null,
      },
      update: {
        prompt: question.prompt,
        instructions: question.instructions,
        skill: question.skill,
        questionType: question.questionType,
        scope: "EXAM_ONLY",
        difficulty: "MEDIUM",
        explanation: question.explanation,
        correctAnswerId,
        metadata: question.metadata as Prisma.InputJsonValue,
        readingPassageId: question.passageId ?? null,
        listeningScriptId: listeningScriptId ?? null,
      },
    });

    const expectedOptionIds = (question.options ?? []).map((_, index) => `${questionId}-opt-${index + 1}`);
    for (let index = 0; index < (question.options ?? []).length; index++) {
      const optionId = expectedOptionIds[index];
      await prisma.questionOption.upsert({
        where: { id: optionId },
        create: {
          id: optionId,
          questionId,
          text: question.options![index],
          position: index + 1,
        },
        update: { text: question.options![index], position: index + 1, questionId },
      });
    }
    if (expectedOptionIds.length) {
      await prisma.questionOption.deleteMany({
        where: { questionId, id: { notIn: expectedOptionIds } },
      });
    }

    const sectionId = sectionIds.get(question.skill);
    if (!sectionId) throw new Error(`Missing ${question.skill} exam section.`);
    const positionKey = question.skill;
    const position = (sectionQuestionPositions.get(positionKey) ?? 0) + 1;
    sectionQuestionPositions.set(positionKey, position);
    await prisma.examSectionQuestion.upsert({
      where: { sectionId_questionId: { sectionId, questionId } },
      create: { sectionId, questionId, position },
      update: { position },
    });
  }

  const counts = await prisma.examSection.findMany({
    where: { examId: exam.id },
    orderBy: { position: "asc" },
    select: {
      skill: true,
      durationSec: true,
      position: true,
      questions: { select: { question: { select: { questionType: true, skill: true } } } },
    },
  });
  const examErrors = getPracticeExamValidationErrors(counts.map((section) => ({
    skill: section.skill,
    durationSec: section.durationSec,
    position: section.position,
    questionTypes: section.questions.map(({ question }) => question.questionType),
    questionSkills: section.questions.map(({ question }) => question.skill),
  })));
  if (examErrors.length) throw new Error(`Seeded exam validation failed:\n${examErrors.join("\n")}`);
  for (const section of counts) {
    if (section.questions.length !== expectedQuestionCounts[section.skill]) {
      throw new Error(`${section.skill} seeded ${section.questions.length} questions; expected ${expectedQuestionCounts[section.skill]}.`);
    }
  }
  console.log(`Seeded ${exam.status.toLowerCase()} ${exam.title}: ${counts.map((section) => `${section.skill} ${section.questions.length}`).join(", ")}.`);
}

async function seedPracticeQuestionPool() {
  for (const passage of practicePoolPassages) {
    await prisma.readingPassage.upsert({
      where: { id: passage.id },
      create: {
        ...passage,
        wordCount: passage.content.split(/\s+/).length,
        source: "Original independent practice content",
      },
      update: {
        title: passage.title,
        content: passage.content,
        wordCount: passage.content.split(/\s+/).length,
      },
    });
  }

  for (const script of practicePoolScripts) {
    await prisma.listeningScript.upsert({
      where: { id: script.id },
      create: script,
      update: script,
    });
  }

  for (const question of practicePoolQuestions) {
    const optionIds = (question.options ?? []).map((_, index) => `${question.id}-opt-${index + 1}`);
    const correctAnswerId = question.correctOptionIndex === undefined
      ? null
      : optionIds[question.correctOptionIndex];
    if (question.correctOptionIndex !== undefined && !correctAnswerId) {
      throw new Error(`Practice question ${question.id} has an invalid correct option index.`);
    }

    await prisma.question.upsert({
      where: { id: question.id },
      create: {
        id: question.id,
        prompt: question.prompt,
        instructions: question.instructions,
        skill: question.skill,
        questionType: question.questionType,
        scope: "PRACTICE_ONLY",
        difficulty: question.difficulty,
        explanation: question.explanation,
        correctAnswerId,
        metadata: (question.metadata ?? {}) as Prisma.InputJsonValue,
        readingPassageId: question.readingPassageId,
        listeningScriptId: question.listeningScriptId,
      },
      update: {
        prompt: question.prompt,
        instructions: question.instructions,
        skill: question.skill,
        questionType: question.questionType,
        scope: "PRACTICE_ONLY",
        difficulty: question.difficulty,
        explanation: question.explanation,
        correctAnswerId,
        metadata: (question.metadata ?? {}) as Prisma.InputJsonValue,
        readingPassageId: question.readingPassageId,
        listeningScriptId: question.listeningScriptId,
      },
    });

    for (const [index, text] of (question.options ?? []).entries()) {
      const optionId = optionIds[index];
      await prisma.questionOption.upsert({
        where: { id: optionId },
        create: { id: optionId, questionId: question.id, text, position: index + 1 },
        update: { questionId: question.id, text, position: index + 1 },
      });
    }
    await prisma.questionOption.deleteMany({
      where: {
        questionId: question.id,
        ...(optionIds.length ? { id: { notIn: optionIds } } : {}),
      },
    });
  }

  const counts = await prisma.question.groupBy({
    by: ["skill", "questionType"],
    where: { scope: "PRACTICE_ONLY" },
    _count: { _all: true },
  });
  const questionCountsBySkill = new Map<string, number>();
  for (const item of counts) {
    questionCountsBySkill.set(
      item.skill,
      (questionCountsBySkill.get(item.skill) ?? 0) + item._count._all,
    );
  }
  for (const skill of ["READING", "LISTENING", "SPEAKING", "WRITING"] as const) {
    const count = questionCountsBySkill.get(skill) ?? 0;
    if (count < 12) {
      throw new Error(`${skill} practice pool has ${count} questions; at least 12 are required.`);
    }
  }
  const seededPracticeQuestions = await prisma.question.count({
    where: {
      id: { in: practicePoolQuestions.map((question) => question.id) },
      scope: "PRACTICE_ONLY",
    },
  });
  if (seededPracticeQuestions !== practicePoolQuestions.length) {
    throw new Error("One or more seeded practice questions are missing or have the wrong content scope.");
  }
  const examLinkedPracticeQuestions = await prisma.question.count({
    where: { scope: "PRACTICE_ONLY", sectionQuestions: { some: {} } },
  });
  if (examLinkedPracticeQuestions) {
    throw new Error(`${examLinkedPracticeQuestions} practice-only question(s) are linked to an exam.`);
  }
  const practiceInventory = ["READING", "LISTENING", "WRITING", "SPEAKING"].map((skill) => {
    const typeCounts = counts
      .filter((item) => item.skill === skill)
      .map((item) => `${item.questionType} ${item._count._all}`)
      .join(", ");
    return `${skill} ${questionCountsBySkill.get(skill) ?? 0} (${typeCounts})`;
  });
  console.log(`Seeded independent practice-only questions: ${practiceInventory.join("; ")}.`);
}

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    if (adminPassword.length < 12) throw new Error("ADMIN_PASSWORD must contain at least 12 characters");
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: { role: "ADMIN", status: "ACTIVE" },
      create: {
        email: adminEmail,
        passwordHash,
        name: "Platform Administrator",
        role: "ADMIN",
        status: "ACTIVE",
        emailVerifiedAt: new Date(),
      },
    });
  }

  await prisma.achievement.createMany({
    skipDuplicates: true,
    data: [
      { code: "FIRST_PRACTICE", name: "First practice", description: "Complete your first skill-practice set.", xpReward: 25 },
      { code: "TEN_PRACTICES", name: "Practice regular", description: "Complete ten skill-practice sets.", xpReward: 100 },
      { code: "FIRST_EXAM", name: "First attempt", description: "Complete your first mock exam.", xpReward: 100 },
      { code: "SEVEN_DAY_STREAK", name: "Seven-day streak", description: "Complete a learning activity on seven consecutive days.", xpReward: 250 },
      { code: "VOCABULARY_MASTER", name: "Vocabulary master", description: "Complete a vocabulary review session.", xpReward: 100 },
      { code: "CONSISTENT_LEARNER", name: "Consistent learner", description: "Complete a learning activity in five separate weeks.", xpReward: 200 },
    ],
  });

  await seedOriginalPracticeExam();
  await seedPracticeQuestionPool();
  if (publishSeedExam) {
    console.log("The seeded full exam was published because SEED_PUBLISH_EXAM=true.");
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
