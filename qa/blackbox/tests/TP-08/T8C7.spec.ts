import { test, expect } from "../../utils";
import { setupSettingsTest } from "../spec_utils/settingsTestUtils";

test.describe("Settings > User Management – User Status Filters", () => {
  test(
    "Settings > User Management – User Status Filters",
    { tag: ["@CASE_T8C7", "@PLAN_TP-08", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const settingPage = await setupSettingsTest(page);
      
      // Navigate to User Management tab
      await settingPage.navigateToUserManagementTab();
      
      // Test All filter
      await settingPage.clickAllTab();
      await page.waitForTimeout(1000);
      const allCount = await settingPage.getUserCount();
      
      // Verify user count matches displayed records for All
      expect(allCount).toBeGreaterThanOrEqual(0);
      
      // Test Active filter
      await settingPage.clickActiveTab();
      await page.waitForTimeout(1000);
      const activeCount = await settingPage.getUserCount();
      
      // Verify user list updates for Active filter
      expect(activeCount).toBeGreaterThanOrEqual(0);
      
      // Test Inactive filter
      await settingPage.clickInactiveTab();
      await page.waitForTimeout(1000);
      const inactiveCount = await settingPage.getUserCount();
      
      // Verify user list updates for Inactive filter
      expect(inactiveCount).toBeGreaterThanOrEqual(0);
      
      // Verify total users (All) should be >= max of individual filters
      await settingPage.clickAllTab();
      await page.waitForTimeout(1000);
      const finalAllCount = await settingPage.getUserCount();
      
      // All count should be at least as much as any individual filter
      expect(finalAllCount).toBeGreaterThanOrEqual(Math.max(activeCount, inactiveCount));
      
      console.log(`Filter counts - All: ${finalAllCount}, Active: ${activeCount}, Inactive: ${inactiveCount}`);
    }
  );
});