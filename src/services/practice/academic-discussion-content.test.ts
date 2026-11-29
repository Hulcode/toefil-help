import { describe, expect, it } from "vitest";
import { parseAcademicDiscussion } from "./academic-discussion-content";

describe("parseAcademicDiscussion", () => {
  it("separates the professor's prompt from labeled student replies", () => {
    expect(parseAcademicDiscussion(
      "Professor: Should the library stay open later?\n\nMaya: Later hours would help students.\n\nJordan: Online support could help commuters.",
    )).toEqual({
      professorPrompt: "Should the library stay open later?",
      studentComments: [
        { speaker: "Maya", text: "Later hours would help students." },
        { speaker: "Jordan", text: "Online support could help commuters." },
      ],
    });
  });

  it("keeps an unstructured prompt intact when role labels are unavailable", () => {
    expect(parseAcademicDiscussion("Discuss whether libraries should stay open later.")).toEqual({
      professorPrompt: "Discuss whether libraries should stay open later.",
      studentComments: [],
    });
  });
});
