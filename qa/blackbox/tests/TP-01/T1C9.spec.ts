import { test, expect, LoginPage } from "../../utils";

test.describe("User Profile Drawer Workflow", () => {
  test(
    "User profile drawer functionality",
    { tag: ["@CASE_T1C9", "@PLAN_TP-01", "@PRIORITY_MINOR"] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);

      await loginPage.login();

      const profileIcon = page.getByRole("button", { name: "Account button" });
      await profileIcon.click();

      const profileDrawer = page.locator(
        '[role="dialog"], .MuiDrawer-root, .drawer, [data-testid="profile-drawer"]',
      );
      // Profile drawer opens successfully
      await expect(profileDrawer).toBeVisible();

      // User's name and email are displayed correctly
      const userName = page.locator("text=/[A-Za-z]+ [A-Za-z]+/").first();
      const userEmail = page.locator(String.raw`text=/@.+\./`).first();
      await expect(userName).toBeVisible();
      await expect(userEmail).toBeVisible();

      // All four menu options are visible
      await expect(page.getByText("Account Details")).toBeVisible();
      await expect(page.getByText("Notification Settings")).toBeVisible();
      await expect(page.getByText("Help and Support")).toBeVisible();
      await expect(page.getByRole("button", { name: "Logout" })).toBeVisible();

      // Account Details section shows user information
      await page.getByText("Account Details").click();
      await expect(page.getByText("First Name")).toBeVisible();
      await expect(page.getByText("Last Name")).toBeVisible();
      await expect(page.getByText("Phone Number")).toBeVisible();
      await expect(page.getByText("Role")).toBeVisible();
      await expect(page.getByText("Date of Birth")).toBeVisible();

      // Notification Settings section displays toggle options
      await page.getByText("Notification Settings").click();
      await expect(page.getByText("Reminders")).toBeVisible();
      await expect(page.getByText("Completion")).toBeVisible();

      const reminderToggle = page
        .locator('[role="switch"], input[type="checkbox"], .toggle, .switch')
        .first();
      const completionToggle = page
        .locator('[role="switch"], input[type="checkbox"], .toggle, .switch')
        .last();
      await expect(reminderToggle).toBeVisible();
      await expect(completionToggle).toBeVisible();

      // Help and Support section displays input fields and Submit button
      await page.getByText("Help and Support").click();
      await expect(page.getByText("Title").first()).toBeVisible();
      await expect(page.getByText("Message").first()).toBeVisible();
      await expect(page.getByRole("button", { name: "Submit" })).toBeVisible();

      const titleInput = page.getByRole("textbox", { name: "Title" });
      const messageInput = page.getByRole("textbox", { name: "Message" });
      await expect(titleInput).toBeVisible();
      await expect(messageInput).toBeVisible();

      // Logout button is visible at the bottom
      await expect(page.getByRole("button", { name: "Logout" })).toBeVisible();
    },
  );
});
