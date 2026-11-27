CREATE TYPE "ObjectivePracticeStatus" AS ENUM ('DRAFT', 'SUBMITTED');

ALTER TABLE "learning_activities"
ADD COLUMN "code" TEXT;

CREATE UNIQUE INDEX "learning_activities_code_key"
ON "learning_activities"("code");

ALTER TABLE "learning_activity_completions"
ADD COLUMN "referenceId" TEXT NOT NULL DEFAULT 'legacy';

DROP INDEX "learning_activity_completions_userId_activityId_key";

CREATE UNIQUE INDEX "learning_activity_completions_userId_activityId_referenceId_key"
ON "learning_activity_completions"("userId", "activityId", "referenceId");

ALTER TABLE "speaking_submissions"
ADD COLUMN "revisionNote" TEXT;

ALTER TABLE "writing_submissions"
ADD COLUMN "revisionNote" TEXT;

CREATE TABLE "objective_practice_attempts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "skill" "Skill" NOT NULL,
    "setKey" TEXT NOT NULL,
    "draftKey" TEXT,
    "setTitle" TEXT NOT NULL,
    "status" "ObjectivePracticeStatus" NOT NULL DEFAULT 'DRAFT',
    "score" INTEGER,
    "maxScore" INTEGER,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "objective_practice_attempts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "objective_practice_answers" (
    "id" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "prompt" TEXT NOT NULL,
    "selectedOptionId" TEXT,
    "responseText" TEXT,
    "userAnswer" TEXT,
    "correctAnswer" TEXT,
    "explanation" TEXT,
    "isCorrect" BOOLEAN,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "objective_practice_answers_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "speaking_submission_revisions" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "revisionNo" INTEGER NOT NULL,
    "prompt" TEXT NOT NULL,
    "recordingUrl" TEXT,
    "responseText" TEXT,
    "publicId" TEXT,
    "revisionNote" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "speaking_submission_revisions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "writing_submission_revisions" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "revisionNo" INTEGER NOT NULL,
    "prompt" TEXT NOT NULL,
    "responseText" TEXT NOT NULL,
    "revisionNote" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "writing_submission_revisions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "objective_practice_attempts_draftKey_key"
ON "objective_practice_attempts"("draftKey");
CREATE INDEX "objective_practice_attempts_userId_skill_setKey_status_upda_idx"
ON "objective_practice_attempts"("userId", "skill", "setKey", "status", "updatedAt");
CREATE INDEX "objective_practice_attempts_userId_submittedAt_idx"
ON "objective_practice_attempts"("userId", "submittedAt");
CREATE UNIQUE INDEX "objective_practice_answers_attemptId_questionId_key"
ON "objective_practice_answers"("attemptId", "questionId");
CREATE UNIQUE INDEX "objective_practice_answers_attemptId_position_key"
ON "objective_practice_answers"("attemptId", "position");
CREATE INDEX "objective_practice_answers_questionId_idx"
ON "objective_practice_answers"("questionId");
CREATE INDEX "speaking_submission_revisions_submissionId_createdAt_idx"
ON "speaking_submission_revisions"("submissionId", "createdAt");
CREATE UNIQUE INDEX "speaking_submission_revisions_submissionId_revisionNo_key"
ON "speaking_submission_revisions"("submissionId", "revisionNo");
CREATE INDEX "writing_submission_revisions_submissionId_createdAt_idx"
ON "writing_submission_revisions"("submissionId", "createdAt");
CREATE UNIQUE INDEX "writing_submission_revisions_submissionId_revisionNo_key"
ON "writing_submission_revisions"("submissionId", "revisionNo");

ALTER TABLE "objective_practice_attempts"
ADD CONSTRAINT "objective_practice_attempts_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "objective_practice_answers"
ADD CONSTRAINT "objective_practice_answers_attemptId_fkey"
FOREIGN KEY ("attemptId") REFERENCES "objective_practice_attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "objective_practice_answers"
ADD CONSTRAINT "objective_practice_answers_questionId_fkey"
FOREIGN KEY ("questionId") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "speaking_submission_revisions"
ADD CONSTRAINT "speaking_submission_revisions_submissionId_fkey"
FOREIGN KEY ("submissionId") REFERENCES "speaking_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "writing_submission_revisions"
ADD CONSTRAINT "writing_submission_revisions_submissionId_fkey"
FOREIGN KEY ("submissionId") REFERENCES "writing_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
