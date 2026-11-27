import type { Prisma } from "@/generated/prisma/client";
import type { StudyActivityCode } from "./study-activity-types";

const PRACTICE_CODES: StudyActivityCode[] = [
  "READING_PRACTICE",
  "LISTENING_PRACTICE",
  "WRITING_PRACTICE",
  "SPEAKING_PRACTICE",
];

const ACTIVITY_DEFINITIONS: Record<StudyActivityCode, {
  title: string;
  skill: "READING" | "LISTENING" | "WRITING" | "SPEAKING";
  xp: number;
}> = {
  READING_PRACTICE: { title: "Reading practice set", skill: "READING", xp: 10 },
  LISTENING_PRACTICE: { title: "Listening practice set", skill: "LISTENING", xp: 10 },
  WRITING_PRACTICE: { title: "Writing practice set", skill: "WRITING", xp: 10 },
  SPEAKING_PRACTICE: { title: "Speaking practice set", skill: "SPEAKING", xp: 10 },
  VOCABULARY_REVIEW: { title: "Vocabulary review", skill: "WRITING", xp: 5 },
  MOCK_EXAM: { title: "Mock exam", skill: "READING", xp: 50 },
};

const ACHIEVEMENTS = {
  FIRST_PRACTICE: {
    name: "First practice",
    description: "Complete your first skill-practice set.",
    xpReward: 25,
  },
  TEN_PRACTICES: {
    name: "Practice regular",
    description: "Complete ten skill-practice sets.",
    xpReward: 100,
  },
  FIRST_EXAM: {
    name: "First attempt",
    description: "Complete your first mock exam.",
    xpReward: 100,
  },
  SEVEN_DAY_STREAK: {
    name: "Seven-day streak",
    description: "Complete a learning activity on seven consecutive days.",
    xpReward: 250,
  },
  VOCABULARY_MASTER: {
    name: "Vocabulary master",
    description: "Complete a vocabulary review session.",
    xpReward: 100,
  },
  CONSISTENT_LEARNER: {
    name: "Consistent learner",
    description: "Complete a learning activity in five separate weeks.",
    xpReward: 200,
  },
} as const;

type Streak = { dateKey: string; count: number };

export function getUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function calculateStreak(existing: Streak | null, today: string): Streak {
  if (!existing) return { dateKey: today, count: 1 };
  if (existing.dateKey === today || existing.dateKey > today) return existing;
  const previous = new Date(`${today}T00:00:00.000Z`);
  previous.setUTCDate(previous.getUTCDate() - 1);
  return {
    dateKey: today,
    count: existing.dateKey === getUtcDateKey(previous) ? existing.count + 1 : 1,
  };
}

export function getCurrentStreakCount(existing: Streak | null, today: string): number {
  if (!existing) return 0;
  const yesterday = new Date(`${today}T00:00:00.000Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  return existing.dateKey === today || existing.dateKey === getUtcDateKey(yesterday)
    ? existing.count
    : 0;
}

function getUtcWeekKey(date: Date): string {
  const thursday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const weekday = thursday.getUTCDay() || 7;
  thursday.setUTCDate(thursday.getUTCDate() + 4 - weekday);
  const yearStart = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((thursday.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${thursday.getUTCFullYear()}-${week}`;
}

async function unlockAchievement(
  tx: Prisma.TransactionClient,
  userId: string,
  code: keyof typeof ACHIEVEMENTS,
): Promise<number> {
  const definition = ACHIEVEMENTS[code];
  const achievement = await tx.achievement.upsert({
    where: { code },
    create: { code, ...definition },
    update: definition,
  });
  const created = await tx.userAchievement.createMany({
    data: [{ userId, achievementId: achievement.id }],
    skipDuplicates: true,
  });
  return created.count === 0 ? 0 : achievement.xpReward;
}

export async function recordLearningActivity(
  tx: Prisma.TransactionClient,
  {
    userId,
    type,
    referenceId,
    score,
    maxScore,
  }: {
    userId: string;
    type: StudyActivityCode;
    referenceId: string;
    score?: number;
    maxScore?: number;
  },
) {
  if (!userId || !referenceId) throw new Error("A user and activity reference are required.");
  const definition = ACTIVITY_DEFINITIONS[type];
  const activity = await tx.learningActivity.upsert({
    where: { code: type },
    create: {
      code: type,
      title: definition.title,
      skill: definition.skill,
      status: "AVAILABLE",
    },
    update: {},
    select: { id: true },
  });
  const now = new Date();
  const today = getUtcDateKey(now);
  const dailyReferenceId = `${referenceId}:${today}`;
  const created = await tx.learningActivityCompletion.createMany({
    data: [{
      userId,
      activityId: activity.id,
      referenceId: dailyReferenceId,
      metadata: {
        sourceReferenceId: referenceId,
        ...(maxScore === undefined ? {} : { maxScore }),
      },
      ...(score === undefined ? {} : { score }),
    }],
    skipDuplicates: true,
  });
  if (created.count === 0) return { recorded: false, streak: null };

  const existingStreak = await tx.dailyStreak.findUnique({
    where: { userId },
    select: { dateKey: true, count: true },
  });
  const streak = calculateStreak(existingStreak, today);
  if (existingStreak) {
    await tx.dailyStreak.update({ where: { userId }, data: streak });
  } else {
    await tx.dailyStreak.create({ data: { userId, ...streak } });
  }

  const xpEntries: Array<{ userId: string; amount: number; reason: string; referenceId: string }> = [{
    userId,
    amount: definition.xp,
    reason: `activity: ${type}`,
    referenceId: dailyReferenceId,
  }];
  const practiceActivityIds = (await tx.learningActivity.findMany({
    where: { code: { in: PRACTICE_CODES } },
    select: { id: true },
  })).map(({ id }) => id);
  const practiceCount = practiceActivityIds.length
    ? await tx.learningActivityCompletion.count({
      where: { userId, activityId: { in: practiceActivityIds } },
    })
    : 0;
  const completedActivities = await tx.learningActivityCompletion.findMany({
    where: { userId },
    select: { completedAt: true },
  });
  const activeWeeks = new Set(completedActivities.map(({ completedAt }) => getUtcWeekKey(completedAt)));
  const achievementsToUnlock: Array<keyof typeof ACHIEVEMENTS> = [];

  if (practiceCount === 1) achievementsToUnlock.push("FIRST_PRACTICE");
  if (practiceCount >= 10) achievementsToUnlock.push("TEN_PRACTICES");
  if (type === "MOCK_EXAM") {
    const examCount = await tx.learningActivityCompletion.count({
      where: { userId, activityId: activity.id },
    });
    if (examCount === 1) achievementsToUnlock.push("FIRST_EXAM");
  }
  if (type === "VOCABULARY_REVIEW") {
    const vocabularyCount = await tx.learningActivityCompletion.count({
      where: { userId, activityId: activity.id },
    });
    if (vocabularyCount === 1) achievementsToUnlock.push("VOCABULARY_MASTER");
  }
  if (streak.count >= 7) achievementsToUnlock.push("SEVEN_DAY_STREAK");
  if (activeWeeks.size >= 5) achievementsToUnlock.push("CONSISTENT_LEARNER");

  const rewardXp: number[] = [];
  for (const code of achievementsToUnlock) {
    rewardXp.push(await unlockAchievement(tx, userId, code));
  }

  const bonusXp = rewardXp.reduce((sum, amount) => sum + amount, 0);
  const totalXp = definition.xp + bonusXp;
  xpEntries.push(...achievementsToUnlock.flatMap((code, index) =>
    rewardXp[index] > 0
      ? [{ userId, amount: rewardXp[index], reason: `achievement: ${code}`, referenceId: code }]
      : [],
  ));
  await tx.xPTransaction.createMany({ data: xpEntries });

  const existingProgress = await tx.studentProgress.findUnique({
    where: { userId },
    select: { longestStreak: true },
  });
  const progress = await tx.studentProgress.upsert({
    where: { userId },
    create: {
      userId,
      totalXp,
      currentLevel: Math.floor(totalXp / 500) + 1,
      currentStreak: streak.count,
      longestStreak: streak.count,
      lastActiveAt: now,
    },
    update: {
      totalXp: { increment: totalXp },
      currentStreak: streak.count,
      longestStreak: Math.max(streak.count, existingProgress?.longestStreak ?? 0),
      lastActiveAt: now,
    },
  });
  await tx.studentProgress.update({
    where: { userId },
    data: { currentLevel: Math.floor(progress.totalXp / 500) + 1 },
  });

  return { recorded: true, streak };
}
