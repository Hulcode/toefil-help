CREATE TYPE "QuestionScope" AS ENUM ('PRACTICE_ONLY', 'EXAM_ONLY');

ALTER TABLE "questions"
ADD COLUMN "scope" "QuestionScope" NOT NULL DEFAULT 'PRACTICE_ONLY';

UPDATE "questions" AS question
SET "scope" = 'EXAM_ONLY'
WHERE EXISTS (
  SELECT 1
  FROM "exam_section_questions" AS section_question
  WHERE section_question."questionId" = question."id"
);

CREATE INDEX "questions_scope_skill_questionType_difficulty_idx"
ON "questions"("scope", "skill", "questionType", "difficulty");
