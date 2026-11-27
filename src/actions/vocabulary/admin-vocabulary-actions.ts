"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/session";

export async function createVocabularyWordAction(formData: FormData) {
  await requireAdmin();
  const word = String(formData.get("word")).trim();
  const definition = String(formData.get("definition")).trim();
  if (!word || !definition) throw new Error("Word and definition are required");
  await prisma.vocabularyWord.upsert({
    where: { word },
    create: {
      word,
      definition,
      pronunciation: String(formData.get("pronunciation") || "") || null,
      exampleSentence: String(formData.get("exampleSentence") || "") || null,
      difficulty: String(formData.get("difficulty")) as "EASY" | "MEDIUM" | "HARD",
    },
    update: { definition },
  });
  revalidatePath("/admin/vocabulary");
}
