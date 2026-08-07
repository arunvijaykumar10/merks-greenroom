import { test, expect, LoginPage } from "../../utils";
import {
  verify_setupUnions,
  companyDetailsSubmission,
} from "../spec_utils/dashboardUtils";

test.describe("Configure Tax Parameters", () => {
  test(
    "Configure Tax Parameters",
    { tag: ["@CASE_T3C6", "@PLAN_TP-03", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      const navigationSupport = await loginPage.login("admin");
      const dashboardPage =
        await navigationSupport.navigateToDashboardPage(page);
      await companyDetailsSubmission(dashboardPage);
      await dashboardPage.setConfigureTaxParametersStartButton();
      await dashboardPage.fillTaxParameters();
      await dashboardPage.selectTaxParameterRates();
      await dashboardPage.clickSaveButton();
      // 9. Ensure the Tax Parameters details are saved and the button state changes to 'View Form' and the 'Completed' state displays in the Configure Tax Parameters section.
      expect(
        await dashboardPage.verifyConfigureTaxParametersStatus(),
      ).toBeTruthy();
      await verify_setupUnions({});
    },
  );
});
