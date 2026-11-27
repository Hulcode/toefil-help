import { describe, expect, it } from "vitest";
import { groupQuestionsByMaterial } from "./exam-question-groups";

describe("groupQuestionsByMaterial", () => {
  it("groups passage and recording questions while keeping standalone tasks separate", () => {
    const passage = { title: "River study", content: "A passage." };
    const questions = [
      { id: "reading-1", passage, audioKey: null },
      { id: "reading-2", passage, audioKey: null },
      { id: "listening-1", passage: null, audioKey: "script-1" },
      { id: "listening-2", passage: null, audioKey: "script-1" },
      { id: "speaking-1", passage: null, audioKey: null },
      { id: "speaking-2", passage: null, audioKey: null },
    ];

    const groups = groupQuestionsByMaterial(questions);

    expect(groups.map((group) => group.questions.map((question) => question.id))).toEqual([
      ["reading-1", "reading-2"],
      ["listening-1", "listening-2"],
      ["speaking-1"],
      ["speaking-2"],
    ]);
  });
});
