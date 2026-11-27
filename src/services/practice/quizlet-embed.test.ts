import { describe, expect, it } from "vitest";
import { isQuizletFlashcardsEmbed, parseQuizletEmbedInput } from "./quizlet-embed";

describe("parseQuizletEmbedInput", () => {
  it("accepts a Quizlet embed URL and iframe code", () => {
    const url = "https://quizlet.com/833226251/match/embed?i=5ysj6c&x=1jj1";

    expect(parseQuizletEmbedInput(url)).toBe(url);
    expect(parseQuizletEmbedInput(`<iframe src="${url}" height="500"></iframe>`)).toBe(url);
  });

  it("rejects non-Quizlet URLs and non-embed pages", () => {
    expect(() => parseQuizletEmbedInput("https://example.com/833226251/match/embed")).toThrow(/Quizlet URL/);
    expect(() => parseQuizletEmbedInput("http://quizlet.com/833226251/match/embed")).toThrow(/HTTPS/);
    expect(() => parseQuizletEmbedInput("https://quizlet.com/833226251/match")).toThrow(/ends with \/embed/);
  });
});

describe("isQuizletFlashcardsEmbed", () => {
  it("recognizes flashcard embeds without treating Match embeds as flashcards", () => {
    expect(isQuizletFlashcardsEmbed("https://quizlet.com/833226251/flashcards/embed")).toBe(true);
    expect(isQuizletFlashcardsEmbed("https://quizlet.com/833226251/match/embed")).toBe(false);
    expect(isQuizletFlashcardsEmbed("not a URL")).toBe(false);
  });
});
