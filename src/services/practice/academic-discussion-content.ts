export type AcademicDiscussionComment = {
  speaker: string;
  text: string;
};

export type AcademicDiscussionContent = {
  professorPrompt: string;
  studentComments: AcademicDiscussionComment[];
};

export function parseAcademicDiscussion(prompt: string): AcademicDiscussionContent {
  const sections: AcademicDiscussionComment[] = [];
  let currentSection: AcademicDiscussionComment | null = null;

  for (const line of prompt.trim().split(/\r?\n/)) {
    const speakerMatch = line.match(/^\s*([^:\n]{1,40}):\s*(.*)$/);
    if (speakerMatch) {
      if (currentSection) sections.push(currentSection);
      currentSection = { speaker: speakerMatch[1].trim(), text: speakerMatch[2].trim() };
    } else if (currentSection) {
      currentSection.text = `${currentSection.text}\n${line.trim()}`.trim();
    }
  }

  if (currentSection) sections.push(currentSection);

  const professorSections = sections.filter(({ speaker }) => /^professor$/i.test(speaker));
  if (!professorSections.length) {
    return { professorPrompt: prompt.trim(), studentComments: [] };
  }

  return {
    professorPrompt: professorSections.map(({ text }) => text).filter(Boolean).join("\n\n"),
    studentComments: sections.filter(({ speaker }) => !/^professor$/i.test(speaker) && Boolean(speaker)),
  };
}
