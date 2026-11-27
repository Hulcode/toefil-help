import { prisma } from "@/lib/prisma";
import type { Skill } from "@/generated/prisma/enums";

export async function recommendActivities(userId: string) {
  const mistakes = await prisma.mistakeRecord.groupBy({
    by: ["skill"],
    where: { userId, understood: false },
    _count: { id: true },
  });

  return mistakes
    .sort((a, b) => b._count.id - a._count.id)
    .map((item) => ({
      skill: item.skill as Skill,
      reason: `${item._count.id} unresolved mistake${item._count.id === 1 ? "" : "s"}`,
    }));
}
