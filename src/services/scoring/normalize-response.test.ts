import { describe, expect, it } from "vitest";
import { normalizeResponse } from "./normalize-response";

describe("normalizeResponse", () => {
  it("normalizes case, punctuation, and repeated whitespace for short answers", () => {
    expect(normalizeResponse("  THE coral-reef!  ")).toBe("the coral reef");
  });

  it("normalizes full-width characters", () => {
    expect(normalizeResponse("ＴＨＥ reef")).toBe("the reef");
  });
});
