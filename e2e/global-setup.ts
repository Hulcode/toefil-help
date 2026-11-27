import "dotenv/config";
import { execSync } from "node:child_process";
import { Pool } from "pg";
import { getE2eDatabaseUrl } from "./database-url";

export default async function globalSetup() {
  const e2eDatabaseUrl = getE2eDatabaseUrl();
  const baseUrl = new URL(e2eDatabaseUrl);
  baseUrl.searchParams.delete("schema");
  const pool = new Pool({ connectionString: baseUrl.toString(), connectionTimeoutMillis: 10_000 });

  try {
    await pool.query('CREATE SCHEMA IF NOT EXISTS "toafl_e2e"');
  } finally {
    await pool.end();
  }

  const environment = { ...process.env, DATABASE_URL: e2eDatabaseUrl };
  execSync("npx prisma migrate deploy --config prisma7.config.ts", {
    cwd: process.cwd(),
    env: environment,
    stdio: "inherit",
  });

  const fixturePool = new Pool({ connectionString: baseUrl.toString(), connectionTimeoutMillis: 10_000 });
  try {
    await fixturePool.query('DELETE FROM "toafl_e2e"."users" WHERE "id" = $1', ["e2e-student"]);
    await fixturePool.query('DELETE FROM "toafl_e2e"."users" WHERE "id" = $1', ["e2e-writing-student"]);
    await fixturePool.query('DELETE FROM "toafl_e2e"."users" WHERE "id" = $1', ["e2e-objective-student"]);
    await fixturePool.query('DELETE FROM "toafl_e2e"."users" WHERE "id" = $1', ["e2e-admin"]);
    await fixturePool.query('DELETE FROM "toafl_e2e"."questions" WHERE "id" = $1', ["e2e-writing-question"]);
    await fixturePool.query('DELETE FROM "toafl_e2e"."questions" WHERE "id" = $1', ["e2e-reading-question"]);
    await fixturePool.query('DELETE FROM "toafl_e2e"."questions" WHERE "id" = $1', ["e2e-listening-question"]);
    await fixturePool.query('DELETE FROM "toafl_e2e"."questions" WHERE "id" = $1', ["e2e-speaking-question"]);
    await fixturePool.query('DELETE FROM "toafl_e2e"."reading_passages" WHERE "id" = $1', ["e2e-reading-passage"]);
    await fixturePool.query('DELETE FROM "toafl_e2e"."listening_scripts" WHERE "id" = $1', ["e2e-listening-script"]);
    await fixturePool.query(`
      INSERT INTO "toafl_e2e"."users"
        ("id", "email", "passwordHash", "name", "role", "status", "emailVerifiedAt", "updatedAt")
      VALUES
        ('e2e-student', 'e2e-student@toafl-help.test', 'not-used-for-login', 'E2E Student', 'STUDENT', 'ACTIVE', NOW(), NOW()),
        ('e2e-writing-student', 'e2e-writing-student@toafl-help.test', 'not-used-for-login', 'E2E Writing Student', 'STUDENT', 'ACTIVE', NOW(), NOW()),
        ('e2e-objective-student', 'e2e-objective-student@toafl-help.test', 'not-used-for-login', 'E2E Objective Student', 'STUDENT', 'ACTIVE', NOW(), NOW()),
        ('e2e-admin', 'e2e-admin@toafl-help.test', 'not-used-for-login', 'E2E Admin', 'ADMIN', 'ACTIVE', NOW(), NOW())
    `);
    await fixturePool.query(`
      INSERT INTO "toafl_e2e"."questions"
        ("id", "prompt", "skill", "questionType", "scope", "difficulty", "metadata", "updatedAt")
      VALUES (
        'e2e-writing-question',
        'Write a short email asking to reschedule a meeting.',
        'WRITING',
        'WRITE_AN_EMAIL',
        'PRACTICE_ONLY',
        'EASY',
        '{"sampleResponse":"Hello, could we reschedule our meeting for Friday? Thank you."}'::jsonb,
        NOW()
      )
    `);
    await fixturePool.query(`
      INSERT INTO "toafl_e2e"."reading_passages" ("id", "title", "content", "updatedAt")
      VALUES ('e2e-reading-passage', 'Reading persistence passage', 'The observatory opened in 1924 and studies the night sky.', NOW())
    `);
    await fixturePool.query(`
      INSERT INTO "toafl_e2e"."questions"
        ("id", "prompt", "skill", "questionType", "scope", "difficulty", "readingPassageId", "updatedAt")
      VALUES (
        'e2e-reading-question',
        'When did the observatory open?',
        'READING',
        'READ_ACADEMIC_PASSAGE',
        'PRACTICE_ONLY',
        'EASY',
        'e2e-reading-passage',
        NOW()
      )
    `);
    await fixturePool.query(`
      INSERT INTO "toafl_e2e"."question_options" ("id", "questionId", "text", "position")
      VALUES
        ('e2e-reading-option-correct', 'e2e-reading-question', 'In 1924', 1),
        ('e2e-reading-option-wrong', 'e2e-reading-question', 'In 1950', 2)
    `);
    await fixturePool.query(`
      UPDATE "toafl_e2e"."questions"
      SET "correctAnswerId" = 'e2e-reading-option-correct'
      WHERE "id" = 'e2e-reading-question'
    `);
    await fixturePool.query(`
      INSERT INTO "toafl_e2e"."listening_scripts" ("id", "title", "transcript", "updatedAt")
      VALUES ('e2e-listening-script', 'Listening persistence recording', 'The student asks to meet with the professor on Thursday.', NOW())
    `);
    await fixturePool.query(`
      INSERT INTO "toafl_e2e"."questions"
        ("id", "prompt", "skill", "questionType", "scope", "difficulty", "listeningScriptId", "updatedAt")
      VALUES (
        'e2e-listening-question',
        'When does the student want to meet?',
        'LISTENING',
        'CONVERSATION',
        'PRACTICE_ONLY',
        'EASY',
        'e2e-listening-script',
        NOW()
      )
    `);
    await fixturePool.query(`
      INSERT INTO "toafl_e2e"."question_options" ("id", "questionId", "text", "position")
      VALUES
        ('e2e-listening-option-correct', 'e2e-listening-question', 'Thursday', 1),
        ('e2e-listening-option-wrong', 'e2e-listening-question', 'Monday', 2)
    `);
    await fixturePool.query(`
      UPDATE "toafl_e2e"."questions"
      SET "correctAnswerId" = 'e2e-listening-option-correct'
      WHERE "id" = 'e2e-listening-question'
    `);
    await fixturePool.query(`
      INSERT INTO "toafl_e2e"."questions"
        ("id", "prompt", "skill", "questionType", "scope", "difficulty", "metadata", "updatedAt")
      VALUES (
        'e2e-speaking-question',
        'Describe a useful skill you learned.',
        'SPEAKING',
        'TAKE_AN_INTERVIEW',
        'PRACTICE_ONLY',
        'EASY',
        '{"responseTimeSec":45}'::jsonb,
        NOW()
      )
    `);
  } finally {
    await fixturePool.end();
  }
}
