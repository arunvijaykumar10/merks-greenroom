import { test, expect } from "../../utils";
import { setupSettingsTest } from "../spec_utils/settingsTestUtils";

test.describe("Settings > Payroll Setup – Chart of Accounts Download", () => {
  test(
    "Settings > Payroll Setup – Chart of Accounts Download",
    { tag: ["@CASE_T8C9", "@PLAN_TP-08", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const settingPage = await setupSettingsTest(page);
      
      // Navigate to Payroll Setup tab
      await settingPage.navigateToPayrollSetupTab();
      
      // Verify Chart of Accounts section is visible
      await expect(settingPage.getChartOfAccountsHeading()).toBeVisible();
      
      // Verify Download button is visible
      await expect(settingPage.getDownloadButton()).toBeVisible();
      
      // Click Download button and wait for download
      const download = await settingPage.waitForDownload();
      
      // Verify download was successful
      expect(download).toBeTruthy();
      
      // Verify filename contains expected content
      const filename = download.suggestedFilename();
      expect(filename).toBeTruthy();
      expect(filename.toLowerCase()).toMatch(/cost|code|chart|account/);
      
      // Verify no error message is displayed (check for absence of error alerts)
      const errorAlerts = page.locator('[role="alert"]:has-text("error"), .error, .MuiAlert-colorError');
      await expect(errorAlerts).toHaveCount(0);
      
      console.log(`Downloaded file: ${filename}`);
    }
  );
});