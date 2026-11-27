# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: smoke.spec.ts >> writing drafts persist, can be reviewed, and appear in student feedback
- Location: e2e\smoke.spec.ts:106:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Writing practice complete')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText('Writing practice complete') with timeout 5000ms
  - waiting for getByText('Writing practice complete')

```

```yaml
- banner:
  - link "ToaflHelp Practice tests":
    - /url: /dashboard
  - navigation "Main navigation":
    - link "Home":
      - /url: /dashboard
    - link "Full Test":
      - /url: /exams
    - link "TOEFL Guide":
      - /url: /toefl-guide
    - group: Practice
    - button "Log out"
- main:
  - paragraph: Skill-building practice
  - heading "Writing practice" [level=1]
  - paragraph: Choose a set of up to 25 questions. Your responses save automatically; submit each set for instructor feedback and compare it with sample answers.
  - region "Writing practice sets":
    - heading "Choose a writing set" [level=2]
    - paragraph: 1 questions across 1 sets. Each set has up to 25 questions, and drafts save automatically.
    - region "Choose a writing practice set":
      - button "Writing practice Set 1 Writing practice set 1 1 question · final set Selected" [pressed]
    - region "Writing practice questions":
      - heading "Writing practice set" [level=2]
      - paragraph: 1 questions · drafts save automatically
      - text: 1 / 1 answered
      - list:
        - listitem:
          - paragraph: Question 1
          - text: Write an email
          - heading "Write a short email asking to reschedule a meeting." [level=3]
          - text: Your answer
          - 'textbox "Your answer: Write a short email asking to reschedule a meeting."':
            - /placeholder: Write your response...
            - text: Hello, could we move our meeting to Friday afternoon? Please let me know. Thank you.
          - paragraph: 15 words
      - paragraph: Drafts save automatically.
      - button "Submitting..." [disabled]
- alert
```

# Test source

```ts
  20  |     .setProtectedHeader({ alg: "HS256" })
  21  |     .setSubject("e2e-student")
  22  |     .setIssuedAt()
  23  |     .setExpirationTime("5m")
  24  |     .sign(new TextEncoder().encode(secret));
  25  |   await page.context().addCookies([{
  26  |     name: "toafl_session",
  27  |     value: token,
  28  |     url: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3001",
  29  |     httpOnly: true,
  30  |     sameSite: "Lax",
  31  |   }]);
  32  | }
  33  | 
  34  | async function setSession(
  35  |   page: import("@playwright/test").Page,
  36  |   role: "STUDENT" | "ADMIN",
  37  |   subject: string,
  38  | ) {
  39  |   const secret = process.env.AUTH_SECRET;
  40  |   if (!secret) throw new Error("AUTH_SECRET must be configured for browser tests.");
  41  |   const token = await new SignJWT({ role, emailVerified: true })
  42  |     .setProtectedHeader({ alg: "HS256" })
  43  |     .setSubject(subject)
  44  |     .setIssuedAt()
  45  |     .setExpirationTime("5m")
  46  |     .sign(new TextEncoder().encode(secret));
  47  |   await page.context().addCookies([{
  48  |     name: "toafl_session",
  49  |     value: token,
  50  |     url: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3001",
  51  |     httpOnly: true,
  52  |     sameSite: "Lax",
  53  |   }]);
  54  | }
  55  | 
  56  | test("home page renders the platform", async ({ page }) => {
  57  |   await page.goto("/");
  58  |   await expect(page.getByRole("heading", { name: /Prepare for every/ })).toBeVisible();
  59  | });
  60  | 
  61  | test("protected dashboard redirects to login", async ({ page }) => {
  62  |   await page.goto("/dashboard");
  63  |   await expect(page).toHaveURL(/\/login$/);
  64  | });
  65  | 
  66  | test("unverified sessions cannot access protected app routes", async ({ page }) => {
  67  |   await setUnverifiedSession(page);
  68  |   await page.goto("/dashboard");
  69  |   await expect(page).toHaveURL(/\/login\?verification=required$/);
  70  | });
  71  | 
  72  | test("practice feedback is protected", async ({ page }) => {
  73  |   await page.goto("/practice/feedback");
  74  |   await expect(page).toHaveURL(/\/login$/);
  75  | });
  76  | 
  77  | test("student can open writing, speaking, and feedback pages", async ({ page }) => {
  78  |   await setStudentSession(page);
  79  | 
  80  |   await page.goto("/practice/writing");
  81  |   await expect(page.getByRole("heading", { name: "Writing practice", exact: true })).toBeVisible();
  82  |   await page.getByRole("button", { name: /Open this set/ }).first().click();
  83  |   await expect(page.getByText("Drafts save automatically.", { exact: true })).toBeVisible();
  84  | 
  85  |   await page.goto("/practice/speaking");
  86  |   await expect(page.getByRole("heading", { name: "Speaking practice", exact: true })).toBeVisible();
  87  |   await page.getByRole("button", { name: /Open this set/ }).first().click();
  88  |   await expect(page.getByRole("button", { name: /Record answer/ }).first()).toBeVisible();
  89  | 
  90  |   await page.goto("/practice/feedback");
  91  |   await expect(page.getByRole("heading", { name: "My speaking and writing feedback" })).toBeVisible();
  92  |   await expect(page.getByText("No submitted responses yet")).toBeVisible();
  93  | });
  94  | 
  95  | test("administrator can enter the admin dashboard and logout", async ({ page }) => {
  96  |   await setAdminSession(page);
  97  |   await page.goto("/admin/dashboard");
  98  |   await expect(page).toHaveURL(/\/admin\/dashboard$/);
  99  |   await expect(page.getByRole("heading", { name: "Administration" })).toBeVisible();
  100 |   await page.goto("/admin/submissions");
  101 |   await expect(page.getByRole("heading", { name: "Speaking and writing review" })).toBeVisible();
  102 |   await page.getByRole("button", { name: "Log out" }).click();
  103 |   await expect(page).toHaveURL(/\/login$/);
  104 | });
  105 | 
  106 | test("writing drafts persist, can be reviewed, and appear in student feedback", async ({ page }) => {
  107 |   const response = "Hello, could we move our meeting to Friday afternoon? Please let me know. Thank you.";
  108 |   await setStudentSession(page, "e2e-writing-student");
  109 |   await page.goto("/practice/writing");
  110 |   await page.getByRole("button", { name: /Open this set/ }).first().click();
  111 | 
  112 |   const answer = page.getByLabel("Your answer: Write a short email asking to reschedule a meeting.");
  113 |   await answer.fill(response);
  114 |   await expect(page.getByText("Draft saved.")).toBeVisible();
  115 | 
  116 |   await page.reload();
  117 |   await page.getByRole("button", { name: /Open this set/ }).first().click();
  118 |   await expect(page.getByLabel("Your answer: Write a short email asking to reschedule a meeting.")).toHaveValue(response);
  119 |   await page.getByRole("button", { name: /Submit for feedback & see samples/ }).click();
> 120 |   await expect(page.getByText("Writing practice complete")).toBeVisible();
      |                                                             ^ Error: expect(locator).toBeVisible() failed
  121 | 
  122 |   await page.context().clearCookies();
  123 |   await setAdminSession(page);
  124 |   await page.goto("/admin/submissions");
  125 |   await expect(page.getByText(response, { exact: true })).toBeVisible();
  126 |   await page.getByRole("button", { name: "Mark in review" }).click();
  127 |   await page.getByLabel("Return for revision").fill("Include the proposed meeting time in the opening sentence.");
  128 |   await page.getByRole("button", { name: "Send revision request" }).click();
  129 |   await expect(page.getByText("No submissions are waiting for review.")).toBeVisible();
  130 | 
  131 |   await page.context().clearCookies();
  132 |   await setStudentSession(page);
  133 |   await page.goto("/practice/feedback");
  134 |   await expect(page.getByText("Include the proposed meeting time in the opening sentence.")).toBeVisible();
  135 |   const revisedResponse = "Hello, could we move our meeting to Friday at 2 PM? Please let me know. Thank you.";
  136 |   await page.getByLabel("Revised response").fill(revisedResponse);
  137 |   await page.getByRole("button", { name: "Submit revised response" }).click();
  138 |   await expect(page.getByText("Waiting for review")).toBeVisible();
  139 |   await page.getByText("Previous versions (1)").click();
  140 |   await expect(page.getByText(response, { exact: true })).toBeVisible();
  141 | 
  142 |   await page.context().clearCookies();
  143 |   await setAdminSession(page);
  144 |   await page.goto("/admin/submissions");
  145 |   await expect(page.getByText(revisedResponse, { exact: true })).toBeVisible();
  146 |   await page.getByLabel("Score for Task fulfillment and development").selectOption("4");
  147 |   await page.getByLabel("Score for Organization and cohesion").selectOption("3");
  148 |   await page.getByLabel("Score for Language use").selectOption("2");
  149 |   await page.getByLabel("Feedback", { exact: true }).fill("Your request is clear and polite. Add a specific reason if appropriate.");
  150 |   await page.getByLabel(/Corrections or practice points/).fill("Keep the request concise and include a clear closing.");
  151 |   await page.getByRole("button", { name: "Save feedback" }).click();
  152 |   await expect(page.getByText("No submissions are waiting for review.")).toBeVisible();
  153 | 
  154 |   await page.context().clearCookies();
  155 |   await setStudentSession(page);
  156 |   await page.goto("/practice/feedback");
  157 |   await expect(page.getByText("Overall practice score: 3 / 4 · unofficial")).toBeVisible();
  158 |   await expect(page.getByText(revisedResponse, { exact: true })).toBeVisible();
  159 |   await expect(page.getByText("Task fulfillment and development")).toBeVisible();
  160 |   await expect(page.getByText("Your request is clear and polite. Add a specific reason if appropriate.")).toBeVisible();
  161 |   await expect(page.getByText("Keep the request concise and include a clear closing.")).toBeVisible();
  162 | });
  163 | 
  164 | test("objective practice drafts, results, mistakes, and rewards persist", async ({ page }) => {
  165 |   await setStudentSession(page, "e2e-objective-student");
  166 |   await page.goto("/practice/reading");
  167 |   await page.getByRole("button", { name: "Start this set" }).click();
  168 |   await page.getByRole("radio", { name: /In 1950/ }).check();
  169 |   await expect(page.getByText("Progress saved")).toBeVisible();
  170 | 
  171 |   await page.reload();
  172 |   await page.getByRole("button", { name: "Resume saved draft" }).click();
  173 |   await expect(page.getByRole("radio", { name: /In 1950/ })).toBeChecked();
  174 |   await page.getByRole("button", { name: "Submit passage & see answers" }).click();
  175 |   await expect(page.getByText("Incorrect", { exact: true })).toBeVisible({ timeout: 20_000 });
  176 | 
  177 |   await page.goto("/practice/history");
  178 |   await expect(page.getByText("Reading practice set 1")).toBeVisible();
  179 |   await page.getByText("Review 1 answers").click();
  180 |   await expect(page.getByText("Correct answer: In 1924")).toBeVisible();
  181 |   await page.goto("/practice/mistakes");
  182 |   await expect(page.getByText("When did the observatory open?")).toBeVisible();
  183 |   await page.goto("/dashboard");
  184 |   await expect(page.getByText("35 XP")).toBeVisible();
  185 | 
  186 |   await page.goto("/practice/listening");
  187 |   await page.getByRole("button", { name: "Start this set" }).click();
  188 |   await page.getByRole("radio", { name: /Monday/ }).check();
  189 |   await expect(page.getByText("Progress saved")).toBeVisible();
  190 |   await page.reload();
  191 |   await page.getByRole("button", { name: "Resume saved draft" }).click();
  192 |   await expect(page.getByRole("radio", { name: /Monday/ })).toBeChecked();
  193 |   await page.getByRole("button", { name: "Submit passage & see answers" }).click();
  194 |   await expect(page.getByText("Incorrect", { exact: true })).toBeVisible({ timeout: 20_000 });
  195 |   await page.goto("/practice/history");
  196 |   await expect(page.getByText("Listening practice set 1")).toBeVisible();
  197 | });
  198 | 
```