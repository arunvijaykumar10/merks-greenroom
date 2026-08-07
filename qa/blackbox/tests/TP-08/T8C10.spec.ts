import { test, expect } from "../../utils";
import { setupSettingsTest } from "../spec_utils/settingsTestUtils";

test.describe("Settings > Payroll Setup – Signatures Section Display", () => {
  test(
    "Settings > Payroll Setup – Signatures Section Display",
    { tag: ["@CASE_T8C10", "@PLAN_TP-08", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const settingPage = await setupSettingsTest(page);
      
      // Navigate to Payroll Setup tab
      await settingPage.navigateToPayrollSetupTab();
      
      // Scroll to Signatures section
      await settingPage.getSignaturesHeading().scrollIntoViewIfNeeded();
      
      // Verify Signatures section is displayed
      await expect(settingPage.getSignaturesHeading()).toBeVisible();
      
      // Verify Edit option is available for Admin users
      await expect(settingPage.getEditIcon()).toBeVisible();
      
      console.log("Signatures section validation completed successfully");
    }
  );
});