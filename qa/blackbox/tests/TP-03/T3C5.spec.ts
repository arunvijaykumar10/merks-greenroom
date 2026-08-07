import { test, expect, LoginPage } from "../../utils";
import {
  verify_setupUnions,
  companyDetailsSubmission,
} from "../spec_utils/dashboardUtils";

test.describe("Union Setup (For Union Company)", () => {
  test(
    "Union Setup (For Union Company)",
    { tag: ["@CASE_T3C5", "@PLAN_TP-03", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      const navigationSupport = await loginPage.login("admin");
      const dashboardPage =
        await navigationSupport.navigateToDashboardPage(page);
      await companyDetailsSubmission(dashboardPage);
      await dashboardPage.setUpUnionsStartButton();
      await dashboardPage.checkUnionRadioLocator();
      // 3. Ensure the 'Union' can be selectable
      await expect(dashboardPage.unionRadio).toBeEnabled();
      // 3. Ensure the 'Union' dropdown is enabled
      await expect(dashboardPage.unionCombobox).toBeEnabled();
      // 4. Ensure Actors' Equity Association option can be selected
      const aeaSelected = await dashboardPage.clickUnionCombobox();
      expect(aeaSelected).toBe(true);
      await dashboardPage.clickAgreementTypeCombobox();
      await dashboardPage.clickMusicalDramaticCombobox();
      await dashboardPage.fillAeaEmployerIdInput("AEA-01258");
      await dashboardPage.fillAeaProductionTitleInput("THE STARLIGHT ROOM");
      await dashboardPage.fillAeaBusinessRepInput("Dawn R. Kessler");
      // 10. Ensure all the given values are correctly saved and populated
      await expect(dashboardPage.aeaEmployerIdInput).toHaveValue("AEA-01258");
      await expect(dashboardPage.aeaProductionTitleInput).toHaveValue(
        "THE STARLIGHT ROOM",
      );
      await expect(dashboardPage.aeaBusinessRepInput).toHaveValue(
        "Dawn R. Kessler",
      );
      await dashboardPage.clickSaveButton();
      // 10. Ensure the union details are saved and the button state changes to 'View Form' and the 'Completed' state displays
      expect(await dashboardPage.verifySetupUnionsStatus()).toBeTruthy();
      await verify_setupUnions({});
    },
  );
});
