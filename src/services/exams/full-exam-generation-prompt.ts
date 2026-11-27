import { TOEFL_PRACTICE_QUESTION_COUNTS, TOEFL_PRACTICE_SECTIONS } from "./toefl-blueprint";

type SectionSkill = (typeof TOEFL_PRACTICE_SECTIONS)[number]["skill"];

export const CEFR_TARGETS = [
  { value: "A1-A2", label: "A1-A2 (Beginner to elementary)" },
  { value: "A2-B1", label: "A2-B1 (Elementary to intermediate)" },
  { value: "B1-B2", label: "B1-B2 (Intermediate to upper-intermediate)" },
  { value: "B2-C1", label: "B2-C1 (Upper-intermediate to advanced)" },
  { value: "C1-C2", label: "C1-C2 (Advanced to proficient)" },
] as const;

export type CEFRTarget = (typeof CEFR_TARGETS)[number]["value"];
export const DEFAULT_CEFR_TARGET: CEFRTarget = "B2-C1";

const taskDistributions: Record<SectionSkill, string> = {
  READING: "10 COMPLETE_THE_WORDS, 10 READ_IN_DAILY_LIFE, and 30 READ_ACADEMIC_PASSAGE",
  LISTENING: "10 CHOOSE_A_RESPONSE, 15 CONVERSATION, 7 ANNOUNCEMENT, and 15 ACADEMIC_TALK",
  WRITING: "4 BUILD_A_SENTENCE, 4 WRITE_AN_EMAIL, and 4 ACADEMIC_DISCUSSION",
  SPEAKING: "6 LISTEN_AND_REPEAT and 5 TAKE_AN_INTERVIEW",
};

const cefrGuidance: Record<CEFRTarget, string> = {
  "A1-A2": "Use high-frequency everyday vocabulary, short direct sentences, familiar situations, and mostly explicit information. Keep grammar simple and define any necessary unfamiliar term in context.",
  "A2-B1": "Use common everyday and academic vocabulary, mostly short-to-medium sentences, familiar contexts, and straightforward paraphrase or inference. Introduce unfamiliar terms with clear context.",
  "B1-B2": "Use intermediate-to-upper-intermediate vocabulary, varied sentence structures, familiar academic contexts, and moderate paraphrase and inference. Explain specialized concepts in the source material.",
  "B2-C1": "Use upper-intermediate-to-advanced vocabulary, natural complex sentence structures, and precise academic language. Require careful paraphrase, integration of evidence, and reasonable inference while keeping specialized terms understandable from context.",
  "C1-C2": "Use advanced, nuanced vocabulary, varied complex syntax, and subtle but fair distinctions in argument and tone. Require synthesis and inference from the material, not specialist knowledge or obscure idioms.",
};

export function buildFullExamGenerationPrompt(title: string, targetCEFR: CEFRTarget = DEFAULT_CEFR_TARGET) {
  const safeTitle = title.trim();
  if (!safeTitle || safeTitle.length > 160) throw new Error("Enter an exam title up to 160 characters.");
  const quotedTitle = JSON.stringify(safeTitle);

  const sectionInstructions = TOEFL_PRACTICE_SECTIONS.map((section) =>
    `- ${section.skill}: exactly ${TOEFL_PRACTICE_QUESTION_COUNTS[section.skill]} questions (${taskDistributions[section.skill]}).`,
  ).join("\n");
  const example = `{
  "title": ${quotedTitle},
  "description": "Original TOEFL-format practice exam",
  "readingPassages": [
    {"ref":"RP01","title":"Wetland conservation","content":"The field team found that careful [1]conserv_____ protects nesting areas. Local volunteers also monitor the marsh each spring."},
    {"ref":"RD01","title":"Tutoring desk hours","content":"The student tutoring desk opens at 10:00 a.m. on weekdays."},
    {"ref":"RA01","title":"Desert plant adaptation","content":"Some desert plants open their stomata at night, when temperatures are lower and less water evaporates. They store carbon dioxide and use it for photosynthesis during the day."}
  ],
  "listeningScripts": [
    {"ref":"LS01","title":"Choose-a-response item 1","transcript":"Could you tell me where the student services office is?","durationSec":5},
    {"ref":"LC01","title":"History project conversation","transcript":"I have to submit my history project next week, but I have not found enough reliable sources. The librarian suggests using the university catalog and a subject database. The student says they will try both before meeting the professor.","durationSec":25},
    {"ref":"SP01","title":"Speaking repeat item 1","transcript":"The campus shuttle stops beside the science building.","durationSec":5}
  ],
  "sections": [
    {"skill":"READING","questions":[
      {"prompt":"Type the complete word for blank 1.","questionType":"COMPLETE_THE_WORDS","difficulty":"MEDIUM","explanation":"The context requires the word conservation to describe protecting the nesting areas.","readingPassageRef":"RP01","metadata":{"answerKey":"conservation"}},
      {"prompt":"According to the notice, when does the tutoring desk open?","questionType":"READ_IN_DAILY_LIFE","difficulty":"MEDIUM","explanation":"The notice states that the desk opens at 10:00 a.m.","options":[{"text":"At 8:00 a.m."},{"text":"At 10:00 a.m."},{"text":"At noon"},{"text":"At 2:00 p.m."}],"correctOptionPosition":2,"readingPassageRef":"RD01"},
      {"prompt":"What is the main purpose of the passage?","questionType":"READ_ACADEMIC_PASSAGE","difficulty":"MEDIUM","explanation":"The passage explains how a nighttime adaptation helps desert plants conserve water.","options":[{"text":"To explain how some desert plants reduce water loss"},{"text":"To argue that desert plants need more fertilizer"},{"text":"To compare desert plants with rainforest trees"},{"text":"To describe how desert plants disperse seeds"}],"correctOptionPosition":1,"readingPassageRef":"RA01"}
    ]},
    {"skill":"LISTENING","questions":[
      {"prompt":"Listen to the speaker and choose the most appropriate response.","questionType":"CHOOSE_A_RESPONSE","difficulty":"MEDIUM","explanation":"The speaker asks for directions, so a helpful location or route answers the question.","options":[{"text":"The office opens at eight on weekdays."},{"text":"I submitted my application yesterday."},{"text":"The student services office is beside the main entrance."},{"text":"The main entrance closes at six."}],"correctOptionPosition":3,"listeningScriptRef":"LS01"},
      {"prompt":"Why does the student speak with the librarian?","questionType":"CONVERSATION","difficulty":"MEDIUM","explanation":"The student needs help finding reliable sources for a history project.","options":[{"text":"To return an overdue book"},{"text":"To find reliable sources for a project"},{"text":"To reserve a study room"},{"text":"To change a class schedule"}],"correctOptionPosition":2,"listeningScriptRef":"LC01"}
    ]},
    {"skill":"WRITING","questions":[
      {"prompt":"You registered for a workshop that conflicts with a required lab. Write to the coordinator to explain the conflict and request another session.","questionType":"WRITE_AN_EMAIL","difficulty":"MEDIUM","instructions":"Address every part of the task.","metadata":{"sampleResponse":"Dear Coordinator, I registered for Tuesday's workshop, but it conflicts with a required lab. Could I attend the Thursday session instead? Thank you for your help. Best, Alex","answerGuidance":"Check that the email explains the conflict and makes a clear request."}}
    ]},
    {"skill":"SPEAKING","questions":[
      {"prompt":"Listen and repeat the sentence exactly as you hear it.","questionType":"LISTEN_AND_REPEAT","difficulty":"MEDIUM","listeningScriptRef":"SP01","metadata":{"sampleResponse":"The campus shuttle stops beside the science building.","responseTimeSec":15}},
      {"prompt":"Describe a skill you want to develop and explain how you will practice it.","questionType":"TAKE_AN_INTERVIEW","difficulty":"MEDIUM","metadata":{"sampleResponse":"I would like to improve my public speaking because it will help me share ideas clearly. I plan to practice by presenting in my study group and asking classmates for feedback.","answerGuidance":"Give a direct answer, a reason, and a specific example.","responseTimeSec":45}}
    ]}
  ]
}`;

  return `Create exactly ONE complete, original TOEFL-format practice exam titled ${quotedTitle}. Do not copy real TOEFL questions, passages, scripts, or proprietary test content. Invent all material.

OUTPUT CONTRACT
- Return ONLY one complete, syntactically valid JSON object matching the exact schema and field names shown below. Do not use Markdown fences, comments, trailing commas, placeholders, or explanatory text.
- Generate the entire exam in one response. Never stop after the template or return partial sections.
- The four sections must appear in this exact order: READING, LISTENING, WRITING, SPEAKING.
- Return exactly 120 questions total and exactly these per-type counts:
${sectionInstructions}
- These are exact counts, not minimums. Do not trade questions between types or sections.
- Every question must have the correct questionType for its section. Do not add a question-level skill field.

TARGET CEFR LEVEL
- Target CEFR range: ${targetCEFR}. Apply it to every student-facing passage, transcript, question, option, explanation, instruction, and sample response.
- ${cefrGuidance[targetCEFR]}
- Calibrate vocabulary frequency, sentence length, grammar complexity, text density, paraphrase, and inference demand to this range. The subject matter may be academic, but a student must not need prior knowledge of that subject to answer.
- Keep CEFR language level separate from the EASY/MEDIUM/HARD question-difficulty labels. Difficulty describes reasoning demand within the selected language range; do not make language artificially obscure to create a HARD item.

MATERIAL AND VARIETY PLAN
- Use concise, unique refs: RP01... for the complete-words passage; RD01...RD10 for daily-life texts; RA01...RA06 for academic passages; unique LS... refs for Listening recordings; and unique SP01...SP06 refs for Speaking repeat sentences. Refs must be unique within each top-level asset array.
- Make the situations, topics, names, locations, and correct-answer positions varied. Avoid repeating the same library, recycling, or campus scenario across the exam. Academic reading passages must cover at least six distinct subject areas (for example biology, history, earth science, psychology, technology, or economics).
- Do not repeat a question, passage, script, prompt scenario, or sample response. Each question must test a distinct detail or skill, not paraphrase another question's answer.
- Give every question a difficulty of EASY, MEDIUM, or HARD. Aim for about 20% EASY, 60% MEDIUM, and 20% HARD in each section, distributed across its task types.

ITEM-WRITING QUALITY
- Every answer must depend on its referenced passage, notice, or recording. A student must not be able to determine the answer from the question stem, title, general knowledge, test-taking tricks, or common sense alone.
- For each objective item, identify the exact sentence, phrase, or combination of details that proves the correct answer. The explanation must point to that evidence in plain language. If removing the source would still leave the answer obvious, rewrite the item.
- Include all information needed to answer in the referenced material. Do not require cultural knowledge, specialist facts, or information from another question or source.
- Make exactly one option defensibly correct from the source. Distractors should be plausible to a student who missed, confused, or overgeneralized a detail, but contradicted or unsupported by the source. Do not use absurd, unrelated, joke, or grammatically impossible distractors.
- Keep the four options parallel in grammar, tone, specificity, and approximate length. Do not make the correct option consistently longer, more detailed, more qualified, or more polished than the distractors. Avoid length, grammar agreement, repeated wording from the stem, absolute words, and conspicuous detail as answer clues.
- Make distractors comparable in length and lexical overlap to the correct option. Use mutually distinct alternatives from the same semantic category; do not make two options partly correct or near-synonyms.
- Do not repeat distinctive words from the question stem only in the correct option. Paraphrase naturally across all options, while keeping every option clear at the selected CEFR level.
- For vocabulary-in-context items, the source context must determine the intended meaning; do not test an isolated dictionary definition. For inference items, the conclusion must follow from specific source evidence, not from assumptions.
- For CHOOSE_A_RESPONSE, all four options must be plausible replies to the recorded utterance; only one should be the best contextually appropriate response. Do not make the distractors obviously rude or nonsensical.

READING REQUIREMENTS
- Create exactly 17 readingPassages: one passage for all 10 COMPLETE_THE_WORDS questions, 10 distinct short daily-life texts (one question per text), and 6 distinct academic passages (five questions per passage).
- The single COMPLETE_THE_WORDS passage must be coherent prose containing exactly ten numbered blanks, numbered [1] through [10], each appearing exactly once. Each blank must use this exact structure: [number]letter-prefix followed immediately by the exact number of underscores for the missing letters, such as [1]restor_____ for answerKey "restoration". The number comes before the visible prefix; there is no space or punctuation between the prefix and underscores. Do not put the number after the underscores or reveal the missing suffix elsewhere. For example, "restor_____ [1]ation" is invalid; use "[1]restor_____" instead. Use only alphabetic answer words and prefixes.
- Each COMPLETE_THE_WORDS question must reference that same passage, say which numbered blank it completes (for example, "Type the complete word for blank 1."), and include metadata.answerKey with the full word. The full answer must start with the visible prefix; the number of underscores must equal the number of missing letters and be at least two. Do not reveal the completed word anywhere in the passage or prompt. Do not include options or correctOptionPosition for COMPLETE_THE_WORDS; the student types the missing suffix inline in the passage.
- Do not add any other numbered underscore blanks to reading passages. Every [number]prefix___ marker must have exactly one matching COMPLETE_THE_WORDS question with that number and passage ref.
- Make the 10 READ_IN_DAILY_LIFE texts genuinely different everyday materials, such as an email, notice, schedule, advertisement, short policy, event listing, or instructions. Give each text its own ref and exactly one question.
- Write 6 original academic passages of roughly 250–350 words each, with five questions tied to each passage. Across the five questions for each passage, test different skills: main idea/purpose, a stated detail, vocabulary in context, inference, and organization/function/reference. Do not ask five near-identical detail questions.

LISTENING REQUIREMENTS
- Create 18 distinct Listening recordings and 6 separate Speaking recordings. All scripts go in listeningScripts with unique refs and integer durationSec values from 1 to 600.
- CHOOSE_A_RESPONSE: create 10 independent recordings, one short speaker utterance and exactly one question per recording. Give every item its own script ref; never attach these items to a conversation, announcement, academic talk, or to each other. Each utterance should present a different natural communicative situation. The transcript contains only the utterance, not its correct response.
- CONVERSATION: create exactly 3 distinct conversations with exactly 5 questions linked to each one. ANNOUNCEMENT: create exactly 2 distinct announcements, one with 3 questions and one with 4. ACADEMIC_TALK: create exactly 3 distinct talks with exactly 5 questions linked to each one. These counts total 47 Listening questions.
- A recording ref may be shared only by its own conversation, announcement, or academic talk questions as specified above. Never share a ref across different Listening types or between Listening and Speaking. Keep each recording's questions together in section order; do not interleave question groups. No recording group may exceed five questions.
- Make each transcript sufficiently detailed to support its linked questions: about 170–250 words for a conversation or academic talk and 80–140 words for an announcement. Use varied settings and academic topics. Set durationSec to a plausible estimate for speaking the transcript naturally.
- Browser speech synthesis reads each transcript with one voice. Write natural spoken language with clear turns and paragraph breaks, but do not include speaker labels such as "Speaker 1:" or "Student:" that would be read aloud. Make turns understandable from the dialogue itself.
- Every Listening question must have exactly four distinct options, exactly one defensible correct answer, a 1-based correctOptionPosition, and a concise explanation grounded in its referenced recording. Distractors should be plausible but clearly incorrect; avoid "all of the above" and "none of the above." Vary correct positions without a visible repeating pattern and distribute them as evenly as possible.
- CHOOSE_A_RESPONSE prompts should ask for the most appropriate reply; its four options must be replies, not more questions. For the other Listening types, vary main idea, purpose, detail, inference, speaker intention, and organization questions appropriately.

WRITING REQUIREMENTS
- Create exactly 4 BUILD_A_SENTENCE, 4 WRITE_AN_EMAIL, and 4 ACADEMIC_DISCUSSION tasks, each with a distinct scenario.
- BUILD_A_SENTENCE: include metadata.answerKey as the exact grammatical target sentence and metadata.tiles as every word/punctuation tile needed to construct it, with no missing or extra tiles. The tiles may be shuffled; arranging them must produce the answerKey exactly. Do not include options, correctOptionPosition, or sampleResponse for this type.
- WRITE_AN_EMAIL: state the recipient, purpose, situation, and all required points. Include a natural, complete metadata.sampleResponse that addresses every point, plus concise metadata.answerGuidance for self-review.
- ACADEMIC_DISCUSSION: present a focused professor's question and a clear discussion context that invites an opinion with reasons or an example. Include an original metadata.sampleResponse that directly answers the question and metadata.evaluationCriteria as an array of 3–5 concise strings.
- Do not include multiple-choice options or correctOptionPosition for any Writing question.

SPEAKING REQUIREMENTS
- Create exactly 6 LISTEN_AND_REPEAT questions and 5 TAKE_AN_INTERVIEW questions.
- Each LISTEN_AND_REPEAT question must have its own unique SP ref that is not used by any Listening question. Its referenced script transcript must be exactly one clear, natural sentence of 8–14 words. Set metadata.sampleResponse to that exact sentence, character for character, including punctuation. Do not use a long conversation/lecture transcript for a repeat item. Use responseTimeSec 15.
- Each TAKE_AN_INTERVIEW question must be a distinct open-ended personal, academic, or campus-life prompt; do not attach listeningScriptRef. Include a natural 2–4 sentence metadata.sampleResponse and responseTimeSec 45 or 60.
- Do not include multiple-choice options or correctOptionPosition for Speaking questions.

ANSWER AND IMPORT RULES
- For every objective multiple-choice question (all READ_IN_DAILY_LIFE, READ_ACADEMIC_PASSAGE, and all Listening questions), provide exactly four nonempty options and a correctOptionPosition from 1 to 4. COMPLETE_THE_WORDS is the sole Reading exception: it is text-entry with metadata.answerKey and has no options or correctOptionPosition.
- Include a concise explanation for every Reading and Listening question. Explain why the correct answer follows from the material; do not introduce facts absent from it.
- Writing and Speaking are self-reviewed, not objectively graded. Do not invent correctOptionPosition or options for them.
- Include metadata.sampleResponse for every Speaking task and every Writing task except BUILD_A_SENTENCE.
- Use only these question fields: prompt, questionType, difficulty, instructions, explanation, options, correctOptionPosition, readingPassageRef, listeningScriptRef, metadata. Use only these metadata fields: answerKey, tiles, sampleResponse, answerGuidance, evaluationCriteria, responseTimeSec.
- Every Reading question must reference a ref in readingPassages. Every Listening question and every LISTEN_AND_REPEAT question must reference a ref in listeningScripts. TAKE_AN_INTERVIEW and Writing questions must not have listeningScriptRef. All refs must resolve exactly once.
- Keep passages and transcripts in their top-level arrays, never inside questions. Do not add media URLs, audio files, fields, comments, or properties not shown in the example. Browser speech synthesis voices the transcript text.
- Before returning the JSON, check that it parses; all section and per-type counts are exact; every question has the correct required/forbidden fields; all refs are unique and resolve; every passage blank maps one-to-one to its question and answerKey; every repeat transcript matches its sampleResponse; and no Listening script is reused by Speaking.

SCHEMA EXAMPLE (illustrative only; the final response must contain the complete counts above):
${example}`;
}
