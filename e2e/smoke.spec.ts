import "dotenv/config";
import { test, expect } from "@playwright/test";
import { SignJWT } from "jose";

async function setStudentSession(
  page: import("@playwright/test").Page,
  subject = "e2e-student",
) {
  await setSession(page, "STUDENT", subject);
}

async function setAdminSession(page: import("@playwright/test").Page) {
  await setSession(page, "ADMIN", "e2e-admin");
}

async function setUnverifiedSession(page: import("@playwright/test").Page) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET must be configured for browser tests.");
  const token = await new SignJWT({ role: "STUDENT" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("e2e-student")
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(new TextEncoder().encode(secret));
  await page.context().addCookies([{
    name: "toafl_session",
    value: token,
    url: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3001",
    httpOnly: true,
    sameSite: "Lax",
  }]);
}

async function setSession(
  page: import("@playwright/test").Page,
  role: "STUDENT" | "ADMIN",
  subject: string,
) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET must be configured for browser tests.");
  const token = await new SignJWT({ role, emailVerified: true })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(subject)
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(new TextEncoder().encode(secret));
  await page.context().addCookies([{
    name: "toafl_session",
    value: token,
    url: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3001",
    httpOnly: true,
    sameSite: "Lax",
  }]);
}

test("home page renders the platform", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Prepare for every/ })).toBeVisible();
});

test("protected dashboard redirects to login", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
});

test("unverified sessions cannot access protected app routes", async ({ page }) => {
  await setUnverifiedSession(page);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?verification=required$/);
});

test("practice feedback is protected", async ({ page }) => {
  await page.goto("/practice/feedback");
  await expect(page).toHaveURL(/\/login$/);
});

test("student can open writing, speaking, and feedback pages", async ({ page }) => {
  await setStudentSession(page);

  await page.goto("/practice/writing");
  await expect(page.getByRole("heading", { name: "Writing practice", exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Open this set/ }).first().click();
  await expect(page.getByText("Drafts save automatically.", { exact: true })).toBeVisible();

  await page.goto("/practice/speaking");
  await expect(page.getByRole("heading", { name: "Speaking practice", exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Open this set/ }).first().click();
  await expect(page.getByRole("button", { name: /Record answer/ }).first()).toBeVisible();

  await page.goto("/practice/feedback");
  await expect(page.getByRole("heading", { name: "My speaking and writing feedback" })).toBeVisible();
  await expect(page.getByText("No submitted responses yet")).toBeVisible();
});

test("administrator can enter the admin dashboard and logout", async ({ page }) => {
  await setAdminSession(page);
  await page.goto("/admin/dashboard");
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Administration" })).toBeVisible();
  await page.goto("/admin/submissions");
  await expect(page.getByRole("heading", { name: "Speaking and writing review" })).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test("writing drafts persist, can be reviewed, and appear in student feedback", async ({ page }) => {
  const response = "Hello, could we move our meeting to Friday afternoon? Please let me know. Thank you.";
  await setStudentSession(page, "e2e-writing-student");
  await page.goto("/practice/writing");
  await page.getByRole("button", { name: /Open this set/ }).first().click();

  const answer = page.getByLabel("Your answer: Write a short email asking to reschedule a meeting.");
  await expect(page.getByText("Your Response:")).toBeVisible();
  await expect(page.getByText("To:")).toBeVisible();
  await expect(page.getByText("Subject:")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cut" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Paste" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Hide Word Count" })).toBeVisible();
  await answer.fill(response);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(answer).toHaveValue("");
  await page.getByRole("button", { name: "Redo" }).click();
  await expect(answer).toHaveValue(response);
  await expect(page.getByText("Draft saved.")).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: /Open this set/ }).first().click();
  await expect(page.getByLabel("Your answer: Write a short email asking to reschedule a meeting.")).toHaveValue(response);
  await page.getByRole("button", { name: /Submit for feedback & see samples/ }).click();
  await expect(page.getByText("Writing practice complete")).toBeVisible();

  await page.context().clearCookies();
  await setAdminSession(page);
  await page.goto("/admin/submissions");
  await expect(page.getByText(response, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Mark in review" }).click();
  await page.getByLabel("Return for revision").fill("Include the proposed meeting time in the opening sentence.");
  await page.getByRole("button", { name: "Send revision request" }).click();
  await expect(page.getByText("No submissions are waiting for review.")).toBeVisible();

  await page.context().clearCookies();
  await setStudentSession(page, "e2e-writing-student");
  await page.goto("/practice/feedback");
  await expect(page.getByText("Include the proposed meeting time in the opening sentence.")).toBeVisible();
  const revisedResponse = "Hello, could we move our meeting to Friday at 2 PM? Please let me know. Thank you.";
  await page.getByLabel("Revised response").fill(revisedResponse);
  await page.getByRole("button", { name: "Submit revised response" }).click();
  await expect(page.getByText("Waiting for review")).toBeVisible();
  await page.getByText("Previous versions (1)").click();
  await expect(page.getByText(response, { exact: true })).toBeVisible();

  await page.context().clearCookies();
  await setAdminSession(page);
  await page.goto("/admin/submissions");
  await expect(page.getByText(revisedResponse, { exact: true })).toBeVisible();
  await page.getByLabel("Score for Task fulfillment and development").selectOption("4");
  await page.getByLabel("Score for Organization and cohesion").selectOption("3");
  await page.getByLabel("Score for Language use").selectOption("2");
  await page.getByLabel("Feedback", { exact: true }).fill("Your request is clear and polite. Add a specific reason if appropriate.");
  await page.getByLabel(/Corrections or practice points/).fill("Keep the request concise and include a clear closing.");
  await page.getByRole("button", { name: "Save feedback" }).click();
  await expect(page.getByText("No submissions are waiting for review.")).toBeVisible();

  await page.context().clearCookies();
  await setStudentSession(page, "e2e-writing-student");
  await page.goto("/practice/feedback");
  await expect(page.getByText("Overall practice score: 3 / 4 · unofficial")).toBeVisible();
  await expect(page.getByText(revisedResponse, { exact: true })).toBeVisible();
  await expect(page.getByText("Task fulfillment and development")).toBeVisible();
  await expect(page.getByText("Your request is clear and polite. Add a specific reason if appropriate.")).toBeVisible();
  await expect(page.getByText("Keep the request concise and include a clear closing.")).toBeVisible();
});

test("objective practice drafts, results, mistakes, and rewards persist", async ({ page }) => {
  await setStudentSession(page, "e2e-objective-student");
  await page.goto("/practice/reading");
  await page.getByRole("button", { name: "Start this set" }).click();
  await page.getByRole("radio", { name: /In 1950/ }).check();
  await expect(page.getByText("Progress saved")).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Resume saved draft" }).click();
  await expect(page.getByRole("radio", { name: /In 1950/ })).toBeChecked();
  await page.getByRole("button", { name: "Submit passage & see answers" }).click();
  await expect(page.getByText("Incorrect", { exact: true })).toBeVisible({ timeout: 20_000 });

  await page.goto("/practice/history");
  await expect(page.getByText("Reading practice set 1")).toBeVisible();
  await page.getByText("Review 1 answers").click();
  await expect(page.getByText("Correct answer: In 1924")).toBeVisible();
  await page.goto("/practice/mistakes");
  await expect(page.getByText("When did the observatory open?")).toBeVisible();
  await page.goto("/dashboard");
  await expect(page.getByText("35 XP")).toBeVisible();

  await page.goto("/practice/listening");
  await page.getByRole("button", { name: "Start this set" }).click();
  await page.getByRole("radio", { name: /Monday/ }).check();
  await expect(page.getByText("Progress saved")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Resume saved draft" }).click();
  await expect(page.getByRole("radio", { name: /Monday/ })).toBeChecked();
  await page.getByRole("button", { name: "Submit passage & see answers" }).click();
  await expect(page.getByText("Incorrect", { exact: true })).toBeVisible({ timeout: 20_000 });
  await page.goto("/practice/history");
  await expect(page.getByText("Listening practice set 1")).toBeVisible();
});
