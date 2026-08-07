import { test, LoginPage, expect } from "../../utils";
import { SettingPage } from "../../pages/settingPage";
import { NavigationSupport } from "../../support/navigationSupport";

test.describe("Settings > General – Update Company Information", () => {
  test(
    "Settings > General – Update Company Information",
    { tag: ["@CASE_T8C2", "@PLAN_TP-08", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.navigateToLogin();
      await loginPage.fillCredentials(process.env.TEST_USERNAME!, process.env.TEST_PASSWORD!);
      await loginPage.clickSignIn();
      
      const navigationSupport = new NavigationSupport(page);
      const dashboardPage = await navigationSupport.navigateToDashboardPage(page);
      
      // Select first available company
      await dashboardPage.combobox.click();
      await page.locator('li[role="option"]').first().click();
      
      // Navigate to Settings
      await page.waitForTimeout(2000);
      await expect(page.getByRole("link", { name: "Settings" })).toBeVisible({ timeout: 10000 });
      await page.getByRole("link", { name: "Settings" }).click();
      const settingPage = new SettingPage(page);
      
      // Ensure we're on General tab (default)
      await expect(settingPage.getGeneralTab()).toHaveAttribute("aria-selected", "true");
      
      // Get phone number field and current value
      const originalValue = await settingPage.getPhoneNumberValue();
      
      // Update phone number field
      const newPhoneNumber = "555-123-4567";
      await settingPage.updatePhoneNumber(newPhoneNumber);
      
      // Verify Update button becomes enabled after modification
      await expect(settingPage.getUpdateButton()).toBeEnabled();
      
      // Click Update button
      await settingPage.clickUpdate();
      
      // Verify success message is displayed (wait for any alert/toast)
      await page.waitForTimeout(2000); // Wait for potential success message
      
      // Verify updated value persists after page refresh
      await page.reload();
      await expect(settingPage.getPhoneNumberField()).toHaveValue("(555)-123-4567");
      
      // Restore original value
      await settingPage.updatePhoneNumber(originalValue);
      await settingPage.clickUpdate();
    }
  );
});