import { test, expect, LoginPage } from "../../utils";
import {
  adminReviewWorkflow,
  verify_InviteOtherPayrollAdmins,
} from "../spec_utils/dashboardUtils";

test.describe(" Invite Other Payroll Admins", () => {
  test(
    " Invite Other Payroll Admins",
    { tag: ["@CASE_T3C10", "@PLAN_TP-03", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      const navigationSupport = await loginPage.login("admin");
      const dashboardPage =
        await navigationSupport.navigateToDashboardPage(page);
      await adminReviewWorkflow(dashboardPage);
      await dashboardPage.clickOnboardPeopleSkipButton();
      await dashboardPage.clickInviteOtherPayrollAdminsStartButton();
      await dashboardPage.fillAdminName();
      await dashboardPage.fillAdminLastName();
      await dashboardPage.fillAdminEmail();
      await dashboardPage.selectRoleTitle();
      await dashboardPage.clickSendInvitationButton();
      //4. Ensure the user is successfully invited and the toast displays 'Admin Invited Successully' text.
      await expect(page.getByText('Admin invited successfully')).toBeVisible();
      // 5. Ensure the 'Invite' state displays on the Invite Other Payroll Admins section
      expect(
        await dashboardPage.verifyInviteOtherPayrollAdmins(),
      ).toBeTruthy();
      await verify_InviteOtherPayrollAdmins(dashboardPage);
    },
  );
});
