ALTER TYPE "SubmissionStatus" ADD VALUE 'DRAFT';

ALTER TABLE "speaking_submissions"
ADD COLUMN "practiceSessionId" TEXT;

ALTER TABLE "writing_submissions"
ADD COLUMN "practiceSessionId" TEXT,
ADD COLUMN "metadata" JSONB NOT NULL DEFAULT '{}';

CREATE UNIQUE INDEX "speaking_submissions_userId_practiceSessionId_questionId_key"
ON "speaking_submissions"("userId", "practiceSessionId", "questionId");

CREATE UNIQUE INDEX "writing_submissions_userId_practiceSessionId_questionId_key"
ON "writing_submissions"("userId", "practiceSessionId", "questionId");

CREATE INDEX "speaking_submissions_userId_status_updatedAt_idx"
ON "speaking_submissions"("userId", "status", "updatedAt");

CREATE INDEX "writing_submissions_userId_status_updatedAt_idx"
ON "writing_submissions"("userId", "status", "updatedAt");
