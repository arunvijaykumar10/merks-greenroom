import { test, LoginPage, expect } from "../../utils";
import { SettingPage } from "../../pages/settingPage";

test.describe(" Settings > Generl > Company Activation and Deactivation Scenario", () => {
  test(
    " Settings > Generl > Company Activation and Deactivation Scenario",
    { tag: ["@CASE_T8C8", "@PLAN_TP-08", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      const navigationSupport = await loginPage.login("admin");
      const dashboardPage =
        await navigationSupport.navigateToDashboardPage(page);
      // Select first available company
      await dashboardPage.combobox.click();
      await page.locator('li[role="option"]').first().click();
      await page.getByRole("link", { name: "Settings" }).click();
      const settingPage = new SettingPage(page);
      await settingPage.getDeactivateText().click();
      //4. Ensure that upon clicking the Deactivate button, a dialog appears with the following:
      // Header:
      // Deactivate Company
      // Warning Message:
      // Are you sure you want to deactivate this company ? This will disable access to all features except Reports and Settings.
      await expect(settingPage.getDialogHeader()).toHaveText(
        "Deactivate Company",
      );
      await expect(settingPage.getDialogWarningMessage()).toHaveText(
        "Are you sure you want to deactivate this company? This will disable access to all features except Reports and Settings.",
      );
      // 4.Ensure 'Deactivate' and 'Cancel' button displays on the dialog.
      await expect(settingPage.getDeactivateButtonByText()).toBeVisible();
      await expect(settingPage.getCancelButton()).toBeVisible();
      await settingPage.getDeactivateButtonByText().click();
      // 5.Ensure 'Company Deactivated Successfully' toast displays in the top right corner.
      await expect(settingPage.getToastMessage()).toBeVisible();
      // 5. Ensure that the toggle switched to 'Deactivate' state
      await expect(settingPage.getCompanyDeactivatedText()).toBeVisible();
      // 5.Ensure that when a company is deactivated, only the Reports and Settings pages remain enabled in the left-side panel, and all other tabs are disabled and cannot be accessed.
      await expect(settingPage.getDashboardLink()).toHaveClass(/--disabled/);
      await expect(settingPage.getPayeesLink()).toHaveClass(/--disabled/);
      await expect(settingPage.getRunPayrollLink()).toHaveClass(/--disabled/);
      await expect(settingPage.getTaxesLink()).toHaveClass(/--disabled/);
      await expect(settingPage.getReportsLink()).not.toHaveClass(/--disabled/);
      await expect(settingPage.getSettingsLink()).not.toHaveClass(/--disabled/);
      await settingPage.getActivateText().click();
      // 7.Ensure 'Company Activated Successfully' toast displays in the top right corner.
      await expect(settingPage.getActivatedToastMessage()).toBeVisible();
      // 7.Ensure that all tabs are enabled on the left-side panel.
      await expect(settingPage.getDashboardLink()).not.toHaveClass(
        /--disabled/,
      );
      await expect(settingPage.getPayeesLink()).not.toHaveClass(/--disabled/);
      await expect(settingPage.getRunPayrollLink()).not.toHaveClass(
        /--disabled/,
      );
      await expect(settingPage.getTaxesLink()).not.toHaveClass(/--disabled/);
      await expect(settingPage.getReportsLink()).not.toHaveClass(/--disabled/);
      await expect(settingPage.getSettingsLink()).not.toHaveClass(/--disabled/);
    },
  );
});