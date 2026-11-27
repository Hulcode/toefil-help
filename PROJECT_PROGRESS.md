# Project Progress

## Current phase

**All platform phases** - implemented in the application; live Neon database provisioned and schema deployed

## Completed

- Scaffolded Next.js with App Router, strict TypeScript, Tailwind 3, and shadcn/ui.
- Added Prisma 7 PostgreSQL configuration and generated the Prisma client.
- Implemented secure session cookies, registration, login, logout, enforced email verification, password reset, and role guards.
- Added admin and student layouts, student management, question management, and exam management.
- Extended Prisma for blueprints, questions, passages, listening scripts, attempts, answers, section results, progression, practice, vocabulary, evaluations, AI jobs, gamification, and notifications.
- Added JSON question imports with Zod and duplicate detection.
- Added exam sequencing, publishing, attempt snapshots, answer saving, objective scoring, and unofficial estimated results.
- Added progression and recommendation services.
- Added reading, listening, writing, speaking, mistake notebook, and spaced-repetition vocabulary surfaces.
- Added human-speaking/writing evaluation queues and result notifications.
- Added OpenAI and Gemini provider abstraction with Zod-validated, never-auto-published draft jobs.
- Added Cloudinary server-side signed-upload configuration.
- Added XP, levels, streak data, achievements, and notification models.
- Added admin analytics and progression dashboards.
- Added focused Vitest coverage for spaced repetition and AI draft validation.
- Provisioned a live Neon PostgreSQL project and deployed the complete initial migration.
- Added a database seed script for platform achievements and the versioned 2026 blueprint.
- Replaced the Next.js placeholder homepage with a responsive platform entry page.
- Added visible student navigation and logout controls.
- Added an initial seeded administrator account setup.
- Verified admin login, dashboard access, and logout through Playwright.
- Added persisted Reading and Listening drafts/results, answer history, and automatic incorrect-answer capture.
- Added daily-idempotent learning activity rewards, calendar-day streaks, and first-practice, ten-practice, first-exam, and seven-day achievements.
- Added instructor review-state and return-for-revision actions, immutable prior-response snapshots, and student resubmission from Feedback.
- Made bootstrap-admin authentication use a persisted administrator record.
- Removed zero-value dashboard fallbacks and added a visible route error boundary.
- Added the additive `202612031200_persist_complete_learning_workflows` migration.
- Expanded browser coverage for verification, objective-practice persistence, mistake capture, rewards, and submission revisions.

## Pending

- Configure `ADMIN_EMAIL` and `ADMIN_PASSWORD` if an initial administrator account is required.
- Configure and verify live email delivery credentials.
- Verify live Cloudinary, OpenAI, Gemini, and TTS credentials.
- Rerun the full browser suite after Neon connectivity is stable. The `toafl_e2e` schema has no pending migrations; the latest run passed 5 of 8 tests, with Prisma `ETIMEDOUT` failures during feedback and objective-practice requests. A direct `SELECT 1` connectivity probe also timed out.
- Add browser coverage for vocabulary/exam reward idempotency and bootstrap-admin email-based login.

## Architecture decisions

- The project uses a modular monolith with feature-focused modules.
- RSC is the default; client components are used only for recording/interactivity.
- Prisma is the only database access layer for server features.
- Server Actions handle mutations and Route Handlers are limited to external integrations.
- AI content remains drafts and is never automatically published.
- Speaking and writing submissions require human evaluation.
- Practice scores are displayed as unofficial estimates only.

## Known issues

- `DATABASE_URL` must be configured with a real PostgreSQL database.
- Apply pending application migrations to the intended deployment database through the normal release process.
- Configure and verify live Resend delivery credentials; user-facing verification and reset flows report delivery state where account creation makes that safe.
- Verify signed Cloudinary upload and Speaking revision submission against configured credentials.
- Live database provisioning and migration application remain external setup tasks.
- Resend, Cloudinary, OpenAI, Gemini, and TTS credentials require environment configuration.
