ALTER TABLE "evaluations"
ADD COLUMN "criterionScores" JSONB NOT NULL DEFAULT '{}';
