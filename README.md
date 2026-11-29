# Toafl Help

Independent TOEFL iBT preparation platform built with Next.js App Router,
TypeScript, Prisma, PostgreSQL, Tailwind CSS, shadcn/ui, and Zod.

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and configure `DATABASE_URL`.
3. Generate the Prisma client:

   ```bash
   npm run prisma:generate
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

## Original practice exam

Seed the database with an unpublished, original four-section TOEFL-format practice exam:

```bash
npm run prisma:seed
```

The seed includes 50 Reading, 47 Listening, 12 Writing, and 11 Speaking questions, with original passages, audio, answer keys, explanations, and instructor guidance. Listening transcripts and answer keys are kept out of the active test view. Speaking and extended Writing responses are submitted for instructor review. The exam remains a draft until an administrator reviews and publishes it. These materials and score estimates are independent practice content, not official ETS materials or scores.

The seed also creates a separate skill-practice pool with 12 Reading, 12 Listening, 12 Writing, and 25 Speaking questions. Practice questions use distinct records and materials from the seeded exam. Full-exam imports create an exam by default. Administrators can instead select the import checkbox to route the exam's questions into the four matching skill-practice areas only; that mode creates no mock exam, and all imported questions remain practice-only. Practice-only imports skip duplicate questions already in the question bank or repeated within the uploaded file. Full-exam imports are rejected if they contain questions already present, preventing duplicate exams. Standalone question-bank items are practice-only by default, and skill-practice pages and submissions only use practice-only questions. When no audio file is attached, Listening and Listen-and-Repeat prompts use browser speech synthesis.

Write-an-email questions use one shared email response editor in writing practice, timed exams, and instructor-requested revisions. Set `metadata.emailTo` and `metadata.emailSubject` to prefill the email header; question-bank forms and JSON imports support both fields. Academic Discussion questions display the professor prompt and student viewpoints separately from the response editor across practice, exams, and revisions.

The seed is repeatable and validates the expected full-exam and skill-practice inventory. The full exam stays a draft by default; set `SEED_PUBLISH_EXAM="true"` in `.env` only when you want to test the published student exam flow.

The section timers are Reading 29 minutes, Listening 27 minutes, Writing 23 minutes, and Speaking 8 minutes. Within the active section, students can skip, revisit, or mark questions for review. They can pause at any time outside an active recording; answers, question position, review marks, and remaining time are saved, and a paused attempt does not expire. A Finish Section button appears after every question is answered and requires confirmation; completed sections cannot be reopened. Sections advance automatically when their timers expire. Listening clips can be paused and continued but are playable only once, with seeking and replay disabled.

All four skill-practice areas divide questions into stable sets of up to 25; only the final set may be smaller. Writing drafts and speaking recordings are saved to the database and restored per set when the student returns. Speaking recordings are uploaded to Cloudinary as drafts; the student can retry failed uploads before submitting a set. Objectively keyed questions and sentence-building tasks are marked automatically. Open-ended Writing and Speaking responses show model answers and let students save an unofficial 0–4 self-mark for each question; Speaking audio is not automatically graded. Submitting Writing or Speaking work also sends the set to the instructor queue at `/admin/submissions`. Instructors score three skill-specific criteria using shared 0–4 anchors; the overall score is the mean rounded to the nearest whole number. Students can check saved self-marks, review status, instructor scores, feedback, and corrections at `/practice/feedback`. These practice ratings are not official TOEFL scores.

Reading and Listening drafts, submitted marks, answer reviews, and incorrect responses persist across visits; completed sets appear in Practice history and incorrect answers in the Mistake notebook. Completing a distinct practice set awards XP once per UTC day. Activity streaks use calendar days, with achievement rewards for practice milestones.

Reading and Listening sets, published mock exams, and Quizlet activities unlock in order within their own sequence. A student needs at least 50% on the previous automatically scored set or mock exam to unlock the next; once passed, a later lower retake score does not relock it. Writing and Speaking practice are not gated. Quizlet scores are not readable by the app, so students confirm completion manually before the next activity unlocks. Existing in-progress mock exams can always be resumed.

Instructors can mark submissions in review or return them for revision. Students resubmit from Feedback, where the previous response remains available. Registration requires email verification; students can resend the verification email from the pending-verification page.

The included TOEFL system explanation PDF is available on the public `/toefl-guide` page and can be opened or downloaded there.

Completed automatically scored practice sets show the raw mark and percentage. Mock-exam results show the same objective mark separately from the unofficial 0–120 estimate; Speaking and extended Writing responses use instructor review rather than automatic grading.

## Database

Create migrations only through Prisma:

```bash
npm run prisma:migrate
npm run prisma:deploy
```

For an existing database that already contains app tables but has no `_prisma_migrations` history, do not run `prisma:deploy` blindly. First compare the live schema with the checked-in migrations and reconcile differences; `prisma migrate resolve --applied` records a verified baseline without executing those historical SQL files.

## Validation

```bash
npm run typecheck
npm run lint
npm run build
npm run test
```

## Playwright smoke tests

```bash
npx playwright install chromium
npm run test:e2e
```

Browser tests use the `toafl_e2e` schema, derived from `E2E_DATABASE_URL` or `DATABASE_URL`; they never use the default `public` schema. The test runner creates the schema, applies migrations, adds temporary fixture records, and removes those records afterward. The database role must be allowed to create schemas. A separate test database URL is recommended.

## Database deployment

Provision PostgreSQL, set `DATABASE_URL`, and apply migrations:

```bash
npm run prisma:generate
npm run prisma:deploy
```

Configure `AUTH_SECRET`, `APP_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, and Cloudinary credentials for spoken-response uploads. API keys must remain server-side.

To enable speaking-recording uploads, copy the Cloudinary cloud name, API key, and API secret from the Cloudinary Console dashboard into `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `.env`, then restart the development server. Never commit the API secret.
