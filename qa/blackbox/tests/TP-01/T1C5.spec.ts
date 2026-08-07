import { test, expect, LoginPage, OnboardingPage } from "../../utils";

test.describe("Onboarding Workflow", () => {
  test(
    "Onboarding basic test",
    { tag: ["@CASE_T1C5", "@PLAN_TP-01", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      const onboardingPage = new OnboardingPage(page);

      // 1.Login page loads successfully.
      // 2.User can enter credentials in the input fields.
      // 3.User is logged in successfully.
      await loginPage.login();

      // 4.Company dropdown is visible and a company can be selected.
      await onboardingPage.selectCompany();

      // 5.User greeting is displayed correctly.
      // 6.Tasks section text is visible.
      // 7.Completion percentage is displayed (e.g., "14% completed").
      // 8."Tasks" header is visible.
      // 12.Completion message is visible.
      const elements = await onboardingPage.getPageElements();
      await expect(elements.userGreeting).toBeVisible();
      await expect(elements.tasksSection).toBeVisible();
      await expect(elements.completionPercentage).toBeVisible();
      await expect(elements.tasksHeader).toBeVisible();
      await expect(elements.completionMessage).toBeVisible();

      // 9.All 7 onboarding tasks are visible.
      const expectedTasks = await onboardingPage.getOnboardingTasks();
      for (const task of expectedTasks) {
        await expect(page.locator(`text="${task}"`)).toBeVisible();
      }

      // 10.Task statuses "Partially Completed" and "Not Started" are displayed.
      const taskStatuses = await onboardingPage.getTaskStatuses();
      await expect(taskStatuses.partiallyCompleted).toBeVisible();
      await expect(taskStatuses.notStarted).toBeVisible();

      // 11.Key task descriptions are displayed correctly.
      const taskDescriptions = await onboardingPage.getTaskDescriptions();
      await expect(taskDescriptions.essential).toBeVisible();
      await expect(taskDescriptions.production).toBeVisible();
      await expect(taskDescriptions.payees).toBeVisible();
    },
  );
});
