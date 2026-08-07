import { test, expect } from "../../utils";
import { PayrollPage } from "../../pages/payrollPage";
import { completePayeeOnboardingWithMockData } from "../spec_utils/payeeUtils";

test.describe("Payroll Page basic view", () => {
  test(
    "Payroll Page basic view",
    { tag: ["@CASE_T5C1", "@PLAN_TP-05", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      await completePayeeOnboardingWithMockData(page);
      const payrollPage = new PayrollPage(page);
      await payrollPage.clickRunPayroll();
      // 3. Ensure that on the Run Payroll screen, near the Run New Payroll button, the payroll period option (Ex: Period: Dec 01, 2025 – Dec 07, 2025) is displayed. Only if this period is shown should the user be allowed to proceed with creating a new payroll run.
      await expect(payrollPage.runNewPayrollButton).toBeVisible();
      await expect(payrollPage.payrollPeriodDisplay).toBeVisible();
      const runPayrollPeriod = await payrollPage.getPayrollPeriodText();
      expect(runPayrollPeriod).toMatch(
        /\w{3}\s+\d{1,2},\s+\d{4}\s*-\s*\w{3}\s+\d{1,2},\s+\d{4}/,
      );
      await payrollPage.clickRunNewPayroll();
      // 4.Ensure that the Confirm Payroll Creation text is displayed with the description:
      // “Are you sure you want to create a new payroll run?”
      await expect(payrollPage.confirmPayrollCreationTitle).toBeVisible();
      await expect(payrollPage.confirmPayrollCreationDescription).toBeVisible();
      // 4. Ensure the period shown here (Period: Dec 01, 2025 – Dec 07, 2025) matches the period displayed in the Run Payroll screen before confirmation.
      await expect(payrollPage.confirmDialogPeriod).toBeVisible();
      const confirmDialogPeriod =
        await payrollPage.getConfirmDialogPeriodText();
      expect(confirmDialogPeriod).toBe(runPayrollPeriod);
      // 4. Ensure the Confirm and Cancel buttons are displayed.
      await expect(payrollPage.confirmButton).toBeVisible();
      await expect(payrollPage.confirmButton).toBeEnabled();
      await expect(payrollPage.cancelButton).toBeVisible();
      await expect(payrollPage.cancelButton).toBeEnabled();
      await payrollPage.clickConfirm();
      // 5.Ensure that after confirming, the user is redirected to the Regular Payroll screen.
      await expect(payrollPage.regularPayrollHeading).toBeVisible();
    },
  );
});
