import { z } from "zod";

export const questionImportSchema = z.object({
  prompt: z.string().trim().min(3).max(5000),
  skill: z.enum(["READING", "LISTENING", "SPEAKING", "WRITING"]),
  questionType: z.enum([
    "COMPLETE_THE_WORDS",
    "READ_IN_DAILY_LIFE",
    "READ_ACADEMIC_PASSAGE",
    "CHOOSE_A_RESPONSE",
    "CONVERSATION",
    "ANNOUNCEMENT",
    "ACADEMIC_TALK",
    "LISTEN_AND_REPEAT",
    "TAKE_AN_INTERVIEW",
    "BUILD_A_SENTENCE",
    "WRITE_AN_EMAIL",
    "ACADEMIC_DISCUSSION",
  ]),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
  explanation: z.string().trim().max(5000).optional(),
  options: z.array(z.object({
    text: z.string().trim().min(1).max(1000),
  })).min(2).optional(),
  correctOptionPosition: z.number().int().min(1).optional(),
  source: z.string().trim().max(500).optional(),
  license: z.string().trim().max(500).optional(),
  metadata: z.object({
    emailTo: z.string().trim().max(200).optional(),
    emailSubject: z.string().trim().max(200).optional(),
  }).strict().optional(),
});

export const questionImportBatchSchema = z.object({
  questions: z.array(questionImportSchema).min(1).max(500),
});
