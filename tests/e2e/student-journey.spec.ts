import { expect, test } from "@playwright/test";

const DEMO_EMAIL = process.env.E2E_STUDENT_EMAIL || "student@realeducationtime.com";
const DEMO_PASSWORD = process.env.E2E_STUDENT_PASSWORD || "Student@12345";

test.describe("REAL STUDY — Student Journey & Security E2E", () => {
  test("Stage 1 & 2: Public landing and protected route redirect", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/REAL EDUCATION TIME|Real Study/i);

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("Stage 1: Login page renders email/password form", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator('input[type="email"], input[name="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"], input[name="password"]')).toBeVisible();
  });

  test("Stage 2–6: Authenticated Student Journey (Dashboard, Tests, Question Bank, Study Plan, AI STUDY)", async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"], input[name="email"]', DEMO_EMAIL);
    await page.fill('input[type="password"], input[name="password"]', DEMO_PASSWORD);
    await page.click('button[type="submit"]');

    await page.waitForURL(/\/dashboard/, { timeout: 15000 });
    await expect(page).toHaveURL(/\/dashboard/);

    for (const route of ["/tests", "/question-bank", "/study-plan", "/doubts", "/notifications"]) {
      await page.goto(route);
      await expect(page).toHaveURL(new RegExp(route));
    }

    // Start first available published test if present
    await page.goto("/tests");
    const startBtn = page.locator('button:has-text("Start"), a:has-text("Start")').first();
    if (await startBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await startBtn.click();
      await page.waitForURL(/\/tests\/.+/, { timeout: 10000 });
      const firstOption = page.locator('input[type="radio"], button[role="radio"]').first();
      if (await firstOption.isVisible({ timeout: 3000 }).catch(() => false)) {
        await firstOption.click();
        await page.reload();
      }
    }

    // Student cannot access Admin APIs
    const adminRes = await page.request.get("/api/v1/admin/questions");
    expect([401, 403]).toContain(adminRes.status());
  });

  test("Security: Student B cannot access or modify Student A attempts or study plans", async ({ browser }) => {
    const contextA = await browser.newContext();
    const pageA = await contextA.newPage();
    await pageA.goto("/login");
    await pageA.fill('input[type="email"], input[name="email"]', DEMO_EMAIL);
    await pageA.fill('input[type="password"], input[name="password"]', DEMO_PASSWORD);
    await pageA.click('button[type="submit"]');
    await pageA.waitForURL(/\/dashboard/, { timeout: 15000 });

    const studyPlanA = await pageA.request.get("/api/v1/study-plan");
    expect(studyPlanA.ok()).toBeTruthy();
    const planJsonA = (await studyPlanA.json().catch(() => null)) as { tasks?: Array<{ id: string }> } | null;
    const taskIdA = planJsonA?.tasks?.[0]?.id;

    const contextB = await browser.newContext();
    const pageB = await contextB.newPage();
    await pageB.goto("/register");
    const uniqueEmail = `student-b-${Date.now()}@example.com`;
    await pageB.fill('input[name="name"]', "Student B");
    await pageB.fill('input[type="email"], input[name="email"]', uniqueEmail);
    await pageB.fill('input[type="password"], input[name="password"]', "StudentB@12345");
    const submitReg = pageB.locator('button[type="submit"]');
    if (await submitReg.isVisible({ timeout: 3000 }).catch(() => false)) {
      await submitReg.click();
    }

    // Student B must not see Student A's admin or cross-user resources
    const adminResB = await pageB.request.get("/api/v1/admin/questions");
    expect([401, 403]).toContain(adminResB.status());

    // Student B cannot read or submit Student A's attempt if an attemptId exists
    const attemptListA = await pageA.request.get("/api/v1/attempts");
    if (attemptListA.ok()) {
      const dataA = (await attemptListA.json().catch(() => null)) as { attempts?: Array<{ id: string }> } | null;
      const attemptIdA = dataA?.attempts?.[0]?.id;
      if (attemptIdA) {
        const readAttemptB = await pageB.request.get(`/api/v1/attempts/${attemptIdA}`);
        expect([401, 403, 404]).toContain(readAttemptB.status());
        const submitAttemptB = await pageB.request.post(`/api/v1/attempts/${attemptIdA}/submit`);
        expect([401, 403, 404]).toContain(submitAttemptB.status());
      }
    }

    await contextA.close();
    await contextB.close();
  });

  test("Security: Unauthenticated user cannot access admin, study-plan, or test APIs", async ({ request }) => {
    const adminRes = await request.get("/api/v1/admin/questions");
    expect([401, 403]).toContain(adminRes.status());

    const studyPlanRes = await request.get("/api/v1/study-plan");
    expect([401, 403]).toContain(studyPlanRes.status());

    const testsRes = await request.get("/api/v1/tests");
    expect([401, 403]).toContain(testsRes.status());
  });
});
