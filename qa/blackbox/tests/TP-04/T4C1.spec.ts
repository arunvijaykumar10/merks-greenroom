import { test, expect } from "../../utils";
import {
  basicInformation,
  workCompensation,
  agentRepresenatives,
  managerRepresenatives,
  taxInformation,
  paymentDetails,
  employeedocuments,
  validateAddNewEmployeePayeeWorkflow,
} from "../spec_utils/payeeUtils";
import { setupCompanyWorkflow } from "../spec_utils/dashboardUtils";
import { PayeePage } from "../../pages/payeesPage";

test.describe("Payee Onboarding > Union - New Employee with Agent and Manager", () => {
  test(
    "Payee Onboarding > Union - New Employee with Agent and Manager",
    { tag: ["@CASE_T4C1", "@PLAN_TP-04", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const { dashboardPage } = await setupCompanyWorkflow(page);
      // 3. Ensure the section label for 'Customize Your Chart of Accounts' is updated to 'Skipped'
      await expect(dashboardPage.customizeChartSkippedText).toBeVisible();
      // 4. Ensure the section label for 'Invite Other Payroll Admins' is updated to 'Skipped'
      await expect(dashboardPage.invitePayrollAdminsSkippedText).toBeVisible();
      await dashboardPage.clickonboardPeopleStartButton();
      const payeePage = new PayeePage(page);
      await basicInformation(payeePage);
      await workCompensation(payeePage);
      await agentRepresenatives(payeePage);
      await managerRepresenatives(payeePage);
      await taxInformation(payeePage);
      await paymentDetails(payeePage);
      await employeedocuments(payeePage);
      validateAddNewEmployeePayeeWorkflow({});
    },
  );
});
