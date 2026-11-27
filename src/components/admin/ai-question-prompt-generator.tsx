"use client";

import { useState } from "react";
import {
  buildQuestionGenerationPrompt,
  questionTasks,
  type PromptDifficulty,
  type PromptQuestionType,
  type PromptSkill,
} from "@/services/question-bank/question-generation-prompt";

const skills: PromptSkill[] = ["READING", "LISTENING", "SPEAKING", "WRITING"];

export function AIQuestionPromptGenerator() {
  const [skill, setSkill] = useState<PromptSkill>("READING");
  const [questionType, setQuestionType] = useState<PromptQuestionType>("READ_ACADEMIC_PASSAGE");
  const [difficulty, setDifficulty] = useState<PromptDifficulty>("MEDIUM");
  const [count, setCount] = useState(5);
  const [copyMessage, setCopyMessage] = useState("");

  const availableTasks = questionTasks.filter((task) => task.skill === skill);
  const prompt = buildQuestionGenerationPrompt({ skill, questionType, difficulty, count });

  async function copyPrompt() {
    if (!navigator.clipboard?.writeText) {
      setCopyMessage("Clipboard access is unavailable. Select and copy the prompt preview below.");
      return;
    }

    try {
      await navigator.clipboard.writeText(prompt);
      setCopyMessage("Prompt copied. Paste it into your AI tool, then paste its JSON response in the bulk import box below.");
    } catch {
      setCopyMessage("Could not copy the prompt. Select and copy the preview below.");
    }
  }

  return (
    <section aria-labelledby="ai-question-prompt-title" className="space-y-4 rounded-xl border p-5">
      <div>
        <h2 className="font-semibold" id="ai-question-prompt-title">Generate a prompt for your AI tool</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose what you need, copy the prompt, ask your AI, then paste its JSON response into JSON bulk import below.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-medium">
          Skill
          <select
            className="h-10 rounded-md border px-3"
            value={skill}
            onChange={(event) => {
              const nextSkill = event.currentTarget.value as PromptSkill;
              setSkill(nextSkill);
              const firstTask = questionTasks.find((task) => task.skill === nextSkill);
              if (firstTask) setQuestionType(firstTask.value);
            }}
          >
            {skills.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Task type
          <select
            className="h-10 rounded-md border px-3"
            value={questionType}
            onChange={(event) => setQuestionType(event.currentTarget.value as PromptQuestionType)}
          >
            {availableTasks.map((task) => <option key={task.value} value={task.value}>{task.label}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Difficulty
          <select
            className="h-10 rounded-md border px-3"
            value={difficulty}
            onChange={(event) => setDifficulty(event.currentTarget.value as PromptDifficulty)}
          >
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Number of questions (1–50)
          <input
            className="h-10 rounded-md border px-3"
            type="number"
            min="1"
            max="50"
            step="1"
            value={count}
            onChange={(event) => setCount(Math.min(50, Math.max(1, Math.floor(Number(event.currentTarget.value) || 1))))}
          />
        </label>
      </div>
      <button className="h-10 rounded-md bg-primary px-4 text-primary-foreground" onClick={copyPrompt} type="button">
        Copy AI prompt
      </button>
      <p aria-live="polite" className="min-h-5 text-sm text-muted-foreground">{copyMessage}</p>
      <details>
        <summary className="cursor-pointer text-sm font-medium">Preview prompt</summary>
        <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-muted/40 p-3 text-xs leading-5">{prompt}</pre>
      </details>
      <p className="text-xs leading-5 text-muted-foreground">
        Review AI-generated questions before importing. Bulk import creates text/options; passage, audio, and transcript assets need separate setup.
      </p>
    </section>
  );
}
