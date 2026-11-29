import Link from "next/link";
import { createQuestionAction, deleteQuestionAction, importQuestionsJsonAction, updateQuestionAction } from "@/actions/admin/question-actions";
import { AIQuestionPromptGenerator } from "@/components/admin/ai-question-prompt-generator";
import { prisma } from "@/lib/prisma";
import type { QuestionType, Skill } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";

export const dynamic = "force-dynamic";

const skills = [
  { value: "READING", label: "Reading" },
  { value: "LISTENING", label: "Listening" },
  { value: "SPEAKING", label: "Speaking" },
  { value: "WRITING", label: "Writing" },
] as const;

const questionTypes = [
  { value: "COMPLETE_THE_WORDS", label: "Complete the Words", skill: "READING" },
  { value: "READ_IN_DAILY_LIFE", label: "Read in Daily Life", skill: "READING" },
  { value: "READ_ACADEMIC_PASSAGE", label: "Read an Academic Passage", skill: "READING" },
  { value: "CHOOSE_A_RESPONSE", label: "Choose a Response", skill: "LISTENING" },
  { value: "CONVERSATION", label: "Conversation", skill: "LISTENING" },
  { value: "ANNOUNCEMENT", label: "Announcement", skill: "LISTENING" },
  { value: "ACADEMIC_TALK", label: "Academic Talk", skill: "LISTENING" },
  { value: "LISTEN_AND_REPEAT", label: "Listen and Repeat", skill: "SPEAKING" },
  { value: "TAKE_AN_INTERVIEW", label: "Take an Interview", skill: "SPEAKING" },
  { value: "BUILD_A_SENTENCE", label: "Build a Sentence", skill: "WRITING" },
  { value: "WRITE_AN_EMAIL", label: "Write an Email", skill: "WRITING" },
  { value: "ACADEMIC_DISCUSSION", label: "Academic Discussion", skill: "WRITING" },
] as const;

const pageSize = 25;

type SearchParams = Record<string, string | string[] | undefined>;

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function getMetadataString(metadata: unknown, key: string) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata) || !(key in metadata)) return "";
  const value = Reflect.get(metadata, key);
  return typeof value === "string" ? value : "";
}

function getFilterHref(values: { skill?: string; questionType?: string; search?: string; page?: number }) {
  const params = new URLSearchParams();
  if (values.skill) params.set("skill", values.skill);
  if (values.questionType) params.set("questionType", values.questionType);
  if (values.search) params.set("search", values.search);
  if (values.page && values.page > 1) params.set("page", String(values.page));
  const query = params.toString();
  return query ? `/admin/question-bank?${query}` : "/admin/question-bank";
}

export default async function QuestionBankPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const requestedSkill = firstParam(params.skill);
  const selectedSkill = skills.some((skill) => skill.value === requestedSkill) ? requestedSkill as Skill : undefined;
  const requestedType = firstParam(params.questionType);
  const selectedQuestionType = questionTypes.find((type) =>
    type.value === requestedType && (!selectedSkill || type.skill === selectedSkill),
  )?.value as QuestionType | undefined;
  const search = (firstParam(params.search) ?? "").trim().slice(0, 100);
  const requestedPage = Number(firstParam(params.page) ?? "1");
  const safePage = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const where: Prisma.QuestionWhereInput = {};
  if (selectedSkill) where.skill = selectedSkill;
  if (selectedQuestionType) where.questionType = selectedQuestionType;
  if (search) where.prompt = { contains: search, mode: "insensitive" };

  const [total, skillCounts] = await Promise.all([
    prisma.question.count({ where }),
    prisma.question.groupBy({ by: ["skill"], _count: { _all: true } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(safePage, totalPages);
  const questions = await prisma.question.findMany({
    where,
    include: { options: { orderBy: { position: "asc" } } },
    orderBy: [{ skill: "asc" }, { questionType: "asc" }, { createdAt: "desc" }],
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  const visibleQuestionTypes = questionTypes.filter((type) => !selectedSkill || type.skill === selectedSkill);
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-6">
      <header>
        <h1 className="text-3xl font-bold">Question bank</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Find and manage questions by skill and task type. The list is paginated so it stays easy to scan.
        </p>
        <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950">
          <strong>Content separation:</strong> Full-exam imports create an exam by default. The import checkbox can instead route its questions into the matching skill-practice areas only; in that mode no mock exam is created. Standalone JSON imports default to practice-only.
        </div>
      </header>

      <section aria-label="Question counts by skill" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <SkillCountCard
          href={getFilterHref({ search })}
          label="All questions"
          count={skillCounts.reduce((sum, item) => sum + item._count._all, 0)}
          active={!selectedSkill}
        />
        {skills.map((skill) => (
          <SkillCountCard
            key={skill.value}
            href={getFilterHref({ skill: skill.value, search })}
            label={skill.label}
            count={skillCounts.find((item) => item.skill === skill.value)?._count._all ?? 0}
            active={selectedSkill === skill.value}
          />
        ))}
      </section>

      <section className="space-y-4 rounded-xl border p-5">
        <div>
          <h2 className="font-semibold">Find questions</h2>
          <p className="mt-1 text-sm text-muted-foreground">Filter by skill or task type, or search for words in a prompt.</p>
        </div>
        <form action="/admin/question-bank" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.5fr_auto]">
          <select className="h-10 rounded-md border px-3" name="skill" defaultValue={selectedSkill ?? ""} aria-label="Filter by skill">
            <option value="">All skills</option>
            {skills.map((skill) => <option key={skill.value} value={skill.value}>{skill.label}</option>)}
          </select>
          <select className="h-10 rounded-md border px-3" name="questionType" defaultValue={selectedQuestionType ?? ""} aria-label="Filter by task type">
            <option value="">All task types</option>
            {visibleQuestionTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
          </select>
          <input className="h-10 rounded-md border px-3" name="search" defaultValue={search} placeholder="Search question text" />
          <button className="h-10 rounded-md bg-primary px-4 text-primary-foreground" type="submit">Apply filters</button>
        </form>
        {(selectedSkill || selectedQuestionType || search) && (
          <Link className="inline-flex text-sm font-medium text-blue-700 underline-offset-4 hover:underline" href="/admin/question-bank">
            Clear filters
          </Link>
        )}
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <form action={createQuestionAction} className="space-y-3 rounded-xl border p-5">
          <h2 className="font-semibold">Create a question manually</h2>
          <p className="text-sm text-muted-foreground">Practice-only questions appear in skill practice. Choose exam-only for content reserved for full exams.</p>
          <input className="h-10 w-full rounded-md border px-3" name="prompt" placeholder="Question prompt" required />
          <textarea className="min-h-20 w-full rounded-md border px-3 py-2" name="instructions" placeholder="Instructions" />
          <textarea className="min-h-20 w-full rounded-md border px-3 py-2" name="explanation" placeholder="Explanation" />
          <div className="grid grid-cols-2 gap-2">
            <select className="h-10 rounded-md border px-2" name="skill" defaultValue="READING">
              <option>READING</option><option>LISTENING</option><option>SPEAKING</option><option>WRITING</option>
            </select>
            <select className="h-10 rounded-md border px-2" name="difficulty" defaultValue="MEDIUM">
              <option>EASY</option><option>MEDIUM</option><option>HARD</option>
            </select>
          </div>
          <select className="h-10 w-full rounded-md border px-2" name="scope" defaultValue="PRACTICE_ONLY" aria-label="Question content scope">
            <option value="PRACTICE_ONLY">Practice only</option>
            <option value="EXAM_ONLY">Exam only</option>
          </select>
          <select className="h-10 w-full rounded-md border px-2" name="questionType" defaultValue="READ_ACADEMIC_PASSAGE">
            {questionTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
          </select>
          <input className="h-10 w-full rounded-md border px-3" name="options" placeholder="Options separated by |" />
          <input className="h-10 w-full rounded-md border px-3" name="correctPosition" type="number" min="1" placeholder="Correct option position" />
          <div className="grid gap-2 sm:grid-cols-2">
            <input className="h-10 rounded-md border px-3" name="emailTo" placeholder="Email recipient (Write an Email only)" />
            <input className="h-10 rounded-md border px-3" name="emailSubject" placeholder="Email subject (Write an Email only)" />
          </div>
          <input className="h-10 w-full rounded-md border px-3" name="source" placeholder="Source/licensing metadata" />
          <input className="h-10 w-full rounded-md border px-3" name="license" placeholder="License" />
          <button className="h-10 rounded-md bg-primary px-4 text-primary-foreground" type="submit">Create question</button>
        </form>

        <div className="space-y-4">
          <AIQuestionPromptGenerator />
          <form action={importQuestionsJsonAction} className="space-y-3 rounded-xl border p-5" id="json-bulk-import">
            <div>
              <h2 className="font-semibold">JSON bulk import</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Paste the AI&apos;s JSON response here. Imports accept up to 500 questions at once.
              </p>
            </div>
            <textarea
              className="min-h-56 w-full rounded-md border px-3 py-2 font-mono text-sm"
              name="json"
              required
              placeholder={'{"questions":[{"prompt":"...","skill":"READING","questionType":"READ_ACADEMIC_PASSAGE","options":[{"text":"A"},{"text":"B"}],"correctOptionPosition":1}]}'}
            />
            <button className="h-10 rounded-md border px-4" type="submit">Validate and import</button>
          </form>
        </div>
      </section>

      <section aria-label="Filtered questions" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold">Questions</h2>
            <p className="text-sm text-muted-foreground">Showing {start}–{end} of {total}</p>
          </div>
          <p className="text-sm text-muted-foreground">Page {page} of {totalPages} · 25 per page</p>
        </div>
        {questions.map((question) => (
          <article className="rounded-xl border p-4" key={question.id}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-medium">{question.prompt}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {question.skill} · {questionTypes.find((type) => type.value === question.questionType)?.label ?? question.questionType} · {question.difficulty} · {question.scope === "PRACTICE_ONLY" ? "Practice only" : "Exam only"}
                </p>
              </div>
              <form action={deleteQuestionAction}>
                <input type="hidden" name="questionId" value={question.id} />
                <button className="text-sm text-red-600" type="submit">Delete</button>
              </form>
            </div>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-medium">Edit question</summary>
              <form action={updateQuestionAction} className="mt-3 grid gap-3">
                <input type="hidden" name="questionId" value={question.id} />
                <textarea className="min-h-20 rounded-md border p-3" name="prompt" defaultValue={question.prompt} required />
                <textarea className="min-h-16 rounded-md border p-3" name="instructions" defaultValue={question.instructions ?? ""} placeholder="Instructions" />
                <textarea className="min-h-16 rounded-md border p-3" name="explanation" defaultValue={question.explanation ?? ""} placeholder="Explanation" />
                {question.questionType === "WRITE_AN_EMAIL" && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      className="h-10 rounded-md border px-3"
                      name="emailTo"
                      defaultValue={getMetadataString(question.metadata, "emailTo")}
                      placeholder="Email recipient"
                    />
                    <input
                      className="h-10 rounded-md border px-3"
                      name="emailSubject"
                      defaultValue={getMetadataString(question.metadata, "emailSubject")}
                      placeholder="Email subject"
                    />
                  </div>
                )}
                <div className="grid gap-3 sm:grid-cols-3">
                  <select className="h-10 rounded-md border px-2" name="scope" defaultValue={question.scope} aria-label="Question content scope">
                    <option value="PRACTICE_ONLY">Practice only</option>
                    <option value="EXAM_ONLY">Exam only</option>
                  </select>
                  <select className="h-10 rounded-md border px-2" name="difficulty" defaultValue={question.difficulty}>
                    <option>EASY</option><option>MEDIUM</option><option>HARD</option>
                  </select>
                  <input className="h-10 rounded-md border px-3 sm:col-span-2" name="options" defaultValue={question.options.map((option) => option.text).join(" | ")} placeholder="Options separated by |" />
                </div>
                <input
                  className="h-10 w-full rounded-md border px-3 sm:max-w-xs"
                  name="correctPosition"
                  type="number"
                  min="1"
                  max={question.options.length || undefined}
                  defaultValue={
                    question.options.findIndex((option) => option.id === question.correctAnswerId) >= 0
                      ? question.options.findIndex((option) => option.id === question.correctAnswerId) + 1
                      : ""
                  }
                  placeholder="Correct option position"
                />
                <button className="h-9 justify-self-start rounded-md border px-4" type="submit">Save changes</button>
              </form>
            </details>
          </article>
        ))}
        {!questions.length && <p className="rounded-xl border p-6 text-sm text-muted-foreground">No questions match these filters.</p>}
        {totalPages > 1 && (
          <nav aria-label="Question pages" className="flex items-center justify-between pt-2">
            <Link
              aria-disabled={page <= 1}
              className={`rounded-md border px-4 py-2 text-sm ${page <= 1 ? "pointer-events-none opacity-50" : "hover:bg-muted"}`}
              href={getFilterHref({ skill: selectedSkill, questionType: selectedQuestionType, search, page: page - 1 })}
              tabIndex={page <= 1 ? -1 : undefined}
            >
              Previous
            </Link>
            <Link
              aria-disabled={page >= totalPages}
              className={`rounded-md border px-4 py-2 text-sm ${page >= totalPages ? "pointer-events-none opacity-50" : "hover:bg-muted"}`}
              href={getFilterHref({ skill: selectedSkill, questionType: selectedQuestionType, search, page: page + 1 })}
              tabIndex={page >= totalPages ? -1 : undefined}
            >
              Next
            </Link>
          </nav>
        )}
      </section>
    </div>
  );
}

function SkillCountCard({
  href,
  label,
  count,
  active,
}: {
  href: string;
  label: string;
  count: number;
  active: boolean;
}) {
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={`rounded-xl border p-4 transition-colors hover:border-blue-300 ${active ? "border-blue-400 bg-blue-50" : "bg-white"}`}
      href={href}
    >
      <span className="block text-sm text-muted-foreground">{label}</span>
      <span className="mt-1 block text-2xl font-bold">{count}</span>
    </Link>
  );
}
