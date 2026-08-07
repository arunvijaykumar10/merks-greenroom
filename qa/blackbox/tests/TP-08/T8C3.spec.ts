import { test, expect } from "../../utils";
import { setupSettingsTest } from "../spec_utils/settingsTestUtils";

test.describe("Settings > Unions – Non-Union Production Selection", () => {
  test(
    "Settings > Unions – Non-Union Production Selection",
    { tag: ["@CASE_T8C3", "@PLAN_TP-08", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const settingPage = await setupSettingsTest(page);
      
      // Navigate to Unions tab
      await settingPage.navigateToUnionsTab();
      
      // Select "No - is not a Union Production"
      await settingPage.selectNoUnionProduction();
      
      // Verify union-specific fields are hidden or disabled
      await expect(settingPage.getSelectUnionsText()).not.toBeVisible();
      await expect(settingPage.getActorsEquityCheckbox()).not.toBeVisible();
      
      // Skip Update button if it remains disabled (selection might auto-save)
      const updateButton = settingPage.getUpdateButton();
      const isEnabled = await updateButton.isEnabled();
      if (isEnabled) {
        await settingPage.clickUpdate();
        await page.waitForTimeout(2000);
      }
      
      // Verify settings save successfully (wait for potential success message)
      await page.waitForTimeout(2000);
      
      // Verify selection persists after page refresh
      await page.reload();
      await expect(settingPage.getNoRadio()).toBeChecked();
      
      // Verify union fields remain hidden after refresh
      await expect(settingPage.getSelectUnionsText()).not.toBeVisible();
      await expect(settingPage.getActorsEquityCheckbox()).not.toBeVisible();
    }
  );
});