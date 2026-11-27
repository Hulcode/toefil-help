ALTER TABLE "vocabulary_words"
ADD COLUMN "partOfSpeech" TEXT,
ADD COLUMN "context" TEXT;

CREATE TABLE "exam_vocabulary" (
    "examId" TEXT NOT NULL,
    "vocabularyWordId" TEXT NOT NULL,
    "context" TEXT,
    CONSTRAINT "exam_vocabulary_pkey" PRIMARY KEY ("examId", "vocabularyWordId"),
    CONSTRAINT "exam_vocabulary_examId_fkey" FOREIGN KEY ("examId") REFERENCES "exams"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "exam_vocabulary_vocabularyWordId_fkey" FOREIGN KEY ("vocabularyWordId") REFERENCES "vocabulary_words"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

ALTER TABLE "speaking_submissions"
ALTER COLUMN "recordingUrl" DROP NOT NULL,
ADD COLUMN "responseText" TEXT,
ADD COLUMN "attemptId" TEXT,
ADD COLUMN "questionId" TEXT;

ALTER TABLE "writing_submissions"
ADD COLUMN "attemptId" TEXT,
ADD COLUMN "questionId" TEXT;

ALTER TABLE "speaking_submissions"
ADD CONSTRAINT "speaking_submissions_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "exam_attempts"("id") ON DELETE SET NULL ON UPDATE CASCADE,
ADD CONSTRAINT "speaking_submissions_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "questions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "writing_submissions"
ADD CONSTRAINT "writing_submissions_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "exam_attempts"("id") ON DELETE SET NULL ON UPDATE CASCADE,
ADD CONSTRAINT "writing_submissions_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "questions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE UNIQUE INDEX "speaking_submissions_attemptId_questionId_key" ON "speaking_submissions"("attemptId", "questionId");
CREATE UNIQUE INDEX "writing_submissions_attemptId_questionId_key" ON "writing_submissions"("attemptId", "questionId");
