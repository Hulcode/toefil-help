import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema, resetPasswordSchema } from "./auth";

describe("authentication validation", () => {
  it("accepts a strong registration password", () => {
    expect(registerSchema.safeParse({
      name: "Student Name",
      email: "student@example.com",
      password: "StrongPassword123",
    }).success).toBe(true);
  });

  it("rejects a weak registration password", () => {
    expect(registerSchema.safeParse({
      name: "Student Name",
      email: "student@example.com",
      password: "password",
    }).success).toBe(false);
  });

  it("normalizes login email", () => {
    expect(loginSchema.parse({
      email: "Student@Example.com ",
      password: "anything",
    }).email).toBe("student@example.com");
  });

  it("requires a substantial reset password", () => {
    expect(resetPasswordSchema.safeParse({
      token: "a".repeat(20),
      password: "StrongPassword123",
    }).success).toBe(true);
  });
});
