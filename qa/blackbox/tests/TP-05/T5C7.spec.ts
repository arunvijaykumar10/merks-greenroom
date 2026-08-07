import { test, expect } from "../../utils";
import {
    timelinePayrollPage,
} from "../spec_utils/payrollUtils";

test.describe("  Payroll Summary -  Submit Payroll Screen", () => {
    test(
        "  Payroll Summary -  Submit Payroll Screen",
        { tag: ["@CASE_T5C7", "@PLAN_TP-05", "@PRIORITY_BLOCKER"] },
        async ({ page }) => {
            const payrollPage = await timelinePayrollPage(page);
            await payrollPage.clickNext();
            await expect(payrollPage.allPayeesLabel).toBeVisible();
            await payrollPage.clickNext();
            await expect(payrollPage.payrollDetailsStepper).toBeVisible();
            await payrollPage.clickNext();
            await expect(payrollPage.unionReportsStepper).toBeVisible();
            await payrollPage.clickNext();
            await expect(payrollPage.reviewPayrollStepper).toBeVisible();
            await payrollPage.clickNext();
            // 3. Ensure the Submit Payroll text is displayed.
            await expect(payrollPage.submitPayroll).toBeVisible();
            // 3. Ensure the Pie chart displays the overall calculation report in % format.  
            await expect(payrollPage.pipchart).toBeVisible();
            await payrollPage.finishPayrollbutton();
            // 4. Ensure the Payroll is submitted to Status for Pending displayed.
            await expect(page.getByText('Pending')).toBeVisible();
        },
    );
});
