CREATE TABLE "practice_quizzes" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "embedUrl" TEXT NOT NULL,
    "published" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "practice_quizzes_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "practice_quizzes_embedUrl_key" ON "practice_quizzes"("embedUrl");

CREATE INDEX "practice_quizzes_published_createdAt_idx" ON "practice_quizzes"("published", "createdAt");

INSERT INTO "practice_quizzes" ("id", "title", "description", "embedUrl", "published", "updatedAt")
VALUES (
    'quizlet-ielts-match',
    'Vocabulary for IELTS - Match',
    'Quizlet Match activity',
    'https://quizlet.com/833226251/match/embed?i=5ysj6c&x=1jj1',
    true,
    CURRENT_TIMESTAMP
);
