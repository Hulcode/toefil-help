import { describe, expect, it } from "vitest";
import { getSentenceTileIndices } from "./sentence-tile-builder";

describe("getSentenceTileIndices", () => {
  it("restores selected tiles from the saved sentence in order", () => {
    expect(getSentenceTileIndices(
      ["Visitors", "can", "pick", "up", "a", "campus", "map"],
      "Visitors can pick up a campus map",
    )).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("supports repeated and multiword tiles", () => {
    expect(getSentenceTileIndices(
      ["We", "need", "to", "pick up", "the", "kit", "We"],
      "We need to pick up the kit We",
    )).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("returns no selected tiles for an answer that cannot be reconstructed", () => {
    expect(getSentenceTileIndices(["We", "agree"], "We disagree")).toEqual([]);
    expect(getSentenceTileIndices(["We", "agree"], null)).toEqual([]);
  });
});
