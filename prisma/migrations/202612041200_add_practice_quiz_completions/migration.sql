CREATE TABLE "practice_quiz_completions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "quizId" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "practice_quiz_completions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "practice_quiz_completions_userId_quizId_key"
ON "practice_quiz_completions"("userId", "quizId");

CREATE INDEX "practice_quiz_completions_userId_completedAt_idx"
ON "practice_quiz_completions"("userId", "completedAt");

ALTER TABLE "practice_quiz_completions"
ADD CONSTRAINT "practice_quiz_completions_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "practice_quiz_completions"
ADD CONSTRAINT "practice_quiz_completions_quizId_fkey"
FOREIGN KEY ("quizId") REFERENCES "practice_quizzes"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
