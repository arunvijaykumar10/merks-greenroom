import { test, expect, LoginPage } from "../../utils";
import {
  companyDetailsSubmission,
  linkBankAccountConfig,
  configureSignatures,
  setupUnions,
  selectCompany,
  configureTaxParametersSubmission,
  verify_sendToGreenRoomForReviewReject,
} from "../spec_utils/dashboardUtils";

test.describe(" Company Submission and Super Admin Reject Workflow", () => {
  test(
    " Company Submission and Super Admin Reject Workflow",
    { tag: ["@CASE_T3C8", "@PLAN_TP-03", "@PRIORITY_BLOCKER"] },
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
      await dashboardPage.clickSendToGreenroomForReview();
      await expect(dashboardPage.submissionPendingText).toBeVisible();
      await dashboardPage.clickLogout();
      await dashboardPage.loginAsSuperAdmin();
      await dashboardPage.clickCompaniesLink();
      await dashboardPage.searchCompanyByName();
      await dashboardPage.clickCompanyLink();
      await dashboardPage.clickStartReview();
      await dashboardPage.fillReviewNotes("Your company has been rejected.");
      await dashboardPage.clickRequestChanges();
      // 9. Ensure the company gets rejected and the texts "Company Changes Requested" and "Review process completed" are displayed below the company.
      const companyChangesRequested =
        await dashboardPage.verifyCompanyChangesRequestedStatus();
      expect(companyChangesRequested).toBe(true);
      await dashboardPage.clickLogout();
      await dashboardPage.loginAsCompanyAdmin();
      await selectCompany(dashboardPage);
      // 11. Ensure the company is not approved and the review section text is updated to "Your submission needs attention. Please review and resubmit." and the button text changed to "Resubmit for Review"
      const submissionNeedsAttention =
        await dashboardPage.verifySubmissionNeedsAttentionStatus();
      expect(submissionNeedsAttention).toBe(true);
      await verify_sendToGreenRoomForReviewReject({});
    },
  );
});
