import { prisma } from "@/lib/prisma";

export async function awardXp(userId: string, amount: number, reason: string, referenceId?: string) {
  if (!Number.isInteger(amount) || amount <= 0 || amount > 1000) {
    throw new Error("Invalid XP award");
  }

  await prisma.$transaction(async (tx) => {
    const existing = referenceId
      ? await tx.xPTransaction.findFirst({ where: { userId, referenceId, reason } })
      : null;
    if (existing) return;

    await tx.xPTransaction.create({
      data: { userId, amount, reason, referenceId },
    });
    const progress = await tx.studentProgress.upsert({
      where: { userId },
      create: { userId, totalXp: amount, currentLevel: 1, lastActiveAt: new Date() },
      update: { totalXp: { increment: amount }, lastActiveAt: new Date() },
    });
    await tx.studentProgress.update({
      where: { userId },
      data: { currentLevel: Math.floor(progress.totalXp / 500) + 1 },
    });
  });
}
