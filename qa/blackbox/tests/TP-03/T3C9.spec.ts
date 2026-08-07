import { test, expect, LoginPage } from "../../utils";
import {
  verify_CustomizeYourChartofAccounts,
  companyDetailsSubmission,
  linkBankAccountConfig,
  configureSignatures,
  setupUnions,
  configureTaxParametersSubmission,
  adminReviewWorkflow,
} from "../spec_utils/dashboardUtils";

test.describe("Cost Code Setup - Greenroom's Cost Code Download Functionality", () => {
  test(
    "Cost Code Setup - Greenroom's Cost Code Download Functionality",
    { tag: ["@CASE_T3C9", "@PLAN_TP-03", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      const navigationSupport = await loginPage.login("admin");
      const dashboardPage =
        await navigationSupport.navigateToDashboardPage(page);
      await companyDetailsSubmission(dashboardPage);
      await linkBankAccountConfig(dashboardPage);
      await configureSignatures(dashboardPage);
      await setupUnions(dashboardPage);
      await configureTaxParametersSubmission(dashboardPage);
      await adminReviewWorkflow(dashboardPage);
      const companyApproved =
        await dashboardPage.selectCompanyAndVerifyStatus();
      expect(companyApproved).toBe(true);
      await dashboardPage.clickCustomizeYourChartofAccountsStartButton();
      await dashboardPage.clickDownloadCsv();
      // 2. Ensure the Greenrooms cost code file should be downloaded and it can be viewable.CSV
      const downloadPromise = page.waitForEvent("download");
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toContain(".csv");
      await dashboardPage.checkNoUploadMyOwn();
      await dashboardPage.uploadSetUpCostCodes();
      await dashboardPage.clickSetupCodes();
      // 5. Ensure the file gets uploaded and the Success snackbar displays as "Cost code uploaded successfuly"
      await dashboardPage.verifyCostCodeUploadSuccess();
      // 5. Ensure the file gets uploaded and the button state changes to 'View Form'
      // 5. Ensure the 'Completed' state displays on the Customize Your Chart of Accounts section
      await dashboardPage.verifyCustomizeChartOfAccountsStatus();
      // 5. Ensure the 'Skip' button should not be displayed.
      await expect(
        dashboardPage.customizeChartOfAccountsSkipButton,
      ).not.toBeVisible();
      await verify_CustomizeYourChartofAccounts({});
    },
  );
});
