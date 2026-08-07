import { test, LoginPage, expect } from "../../utils";
import { verify_createCompany } from "../spec_utils/dashboardUtils";

test.describe("Company detailS Workflow", () => {
  test(
    "Company details submission",
    { tag: ["@CASE_T3C2", "@PLAN_TP-03", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      const navigationSupport = await loginPage.login("admin");
      const dashboardPage =
        await navigationSupport.navigateToDashboardPage(page);
      await dashboardPage.clickCompanyDropdown();
      await dashboardPage.clickaddNewCompany();
      await dashboardPage.clickRegisterButton();
      await dashboardPage.fillRandomEntityName();
      await dashboardPage.selectRandomEntityType();
      await dashboardPage.selectRoleTitle();
      await dashboardPage.fillFEIN();
      await dashboardPage.clickRegisterButton();
      await dashboardPage.clickCompleteCompanyDetailsButton();
      await dashboardPage.fillAddress("24 Waverly Pl");
      // 4.Verify that the Address field auto-populates correctly
      expect(await dashboardPage.address1Input.inputValue()).toBeTruthy();
      expect(await dashboardPage.cityInput.inputValue()).toBeTruthy();
      expect(await dashboardPage.zipCodeInput.inputValue()).toBeTruthy();
      await dashboardPage.fillPhoneNumber("(312)-555-8888");
      await dashboardPage.selectPayFrequency("Bi-Weekly");
      await dashboardPage.selectPayrollDate();
      await dashboardPage.checkCostCodes();
      await dashboardPage.clickSaveButton();
      // 9.Verify that all entered fields are saved successfully.
      expect(await dashboardPage.address1Input.inputValue()).toBeTruthy();
      expect(await dashboardPage.phoneInput.inputValue()).toBe(
        "(312)-555-8888",
      );
      // 9.Verify that the status bar is updated to "Completed" and the "View Form" button is displayed
      expect(
        await dashboardPage.verifyCompleteCompanyDetailsStatus(),
      ).toBeTruthy();
      await verify_createCompany({});
    },
  );
});
