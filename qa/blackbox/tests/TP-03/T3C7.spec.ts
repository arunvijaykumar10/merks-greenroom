import { test, expect, LoginPage } from "../../utils";
import {
  verify_sendToGreenRoomForReview,
  companyDetailsSubmission,
  linkBankAccountConfig,
  configureSignatures,
  setupUnions,
  selectCompany,
  configureTaxParametersSubmission,
} from "../spec_utils/dashboardUtils";

test.describe("Company Review and Approval Workflow", () => {
  test(
    "Company Review and Approval Workflow",
    { tag: ["@CASE_T3C7", "@PLAN_TP-03", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      const navigationSupport = await loginPage.login("admin");
      const dashboardPage =
        await navigationSupport.navigateToDashboardPage(page);
      await companyDetailsSubmission(dashboardPage);
      // 1. Ensure the Review button should not be enabled before all the forms are completed; it should only be enabled after all the forms are completed.
      await expect(dashboardPage.sendToGreenroomButton).toBeDisabled();
      // 1. Ensure the ‘Send to Greenroom for Review’ button is displayed below the Bank Authorization section.
      const requiredSectionsVisible =
        await dashboardPage.checkRequiredSectionsMessage();
      expect(requiredSectionsVisible).toBe(true);
      await linkBankAccountConfig(dashboardPage);
      await configureSignatures(dashboardPage);
      await setupUnions(dashboardPage);
      await configureTaxParametersSubmission(dashboardPage);
      // 2. Ensure the following note is displayed below the Bank Authorization section: “Please complete all required sections before submission.”
      await expect(dashboardPage.sendToGreenRoomHelperText).toBeVisible();
      // 2. Ensure the Tasks bar changes to "100% completed" after completing all the forms.
      await expect(dashboardPage.tasksCompletedText).toBeVisible();
      // 2. Ensure the text of 'Send to Greenroom for Review' button section is changed to "Your draft is ready for submission."
      await expect(dashboardPage.draftReadyText).toBeVisible();
      // 3.Ensure the ‘Send to Greenroom for Review’ button is enabled.
      await expect(dashboardPage.sendToGreenroomButton).toBeEnabled();
      await dashboardPage.clickSendToGreenroomForReview();
      // 3. Ensure the Review section text is updated to "Your submission has been received and is pending review."
      await expect(dashboardPage.submissionPendingText).toBeVisible();
      await dashboardPage.clickLogout();
      await dashboardPage.loginAsSuperAdmin();
      await dashboardPage.clickCompaniesLink();
      await dashboardPage.searchCompanyByName();
      await dashboardPage.clickCompanyLink();
      await dashboardPage.clickStartReview();
      await dashboardPage.clickApprove();
      // 8. Ensure the company is approved and 'Company Approved' and 'Review Process Completed' text is displayed below the company.
      await expect(dashboardPage.companyApprovedText).toBeVisible();
      await expect(dashboardPage.reviewProcessCompletedText).toBeVisible();
      await dashboardPage.clickLogout();
      await dashboardPage.loginAsCompanyAdmin();
      await selectCompany(dashboardPage);
      // 10. Ensure the company gets approved and the review section text is updated to "Your company has been approved! You can now start using TrackC."
      const companyApproved =
        await dashboardPage.selectCompanyAndVerifyStatus();
      expect(companyApproved).toBe(true);
      await verify_sendToGreenRoomForReview({});
    },
  );
});
