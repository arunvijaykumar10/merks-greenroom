import { test, expect } from "../../utils";
import {
    EmployeeLoanoutPayrollCalculation,
    timelinePayrollPage,
} from "../spec_utils/payrollUtils";
import { payee_onboarding_data } from "../spec_utils/mockdata";

test.describe("Payroll – Union Reports Screen", () => {
    test(
        "Payroll – Union Reports Screen validation",
        { tag: ["@CASE_T5C5", "@PLAN_TP-05", "@PRIORITY_BLOCKER"] },
        async ({ page }) => {
            const expectedValues = EmployeeLoanoutPayrollCalculation.calculatePayrollValues();
            const payrollPage = await timelinePayrollPage(page);
            await payrollPage.clickNext();
            await expect(payrollPage.allPayeesLabel).toBeVisible();
            await payrollPage.clickNext();
            await expect(payrollPage.payrollDetailsStepper).toBeVisible();
            await payrollPage.clickNext();
            // 3. Ensure that "Union Reports" is highlighted as the active tab.
            await expect(payrollPage.unionReportsStepper).toBeVisible();
            await expect(payrollPage.unionReportsStepper).toBeVisible();
            // 3. Ensure the Union Name, Union Department, Employee Count, and Status (Pending) are displayed correctly.
            await expect(page.getByText(payee_onboarding_data.employee.union)).toBeVisible();
            await expect(payrollPage.getDepartmentLocator("AEA")).toBeVisible();
            await expect(page.getByText(`${expectedValues.payeesCount} Employees`)).toBeVisible();
            await expect(payrollPage.statusPendingText).toBeVisible();
            // 3. Ensure Review & Submit button is displayed correctly
            await expect(payrollPage.reviewSubmitButton).toBeVisible();
            await expect(payrollPage.reviewSubmitButton).toBeEnabled();
            await payrollPage.reviewSubmitButton.click();
            // 4. Ensure the Union Name, Union Department text are displayed.
            await expect(page.getByText(payee_onboarding_data.employee.union)).toBeVisible();
            await expect(payrollPage.getDepartmentLocator("AEA")).toBeVisible();
            // 4. Ensure the following column headers are displayed correctly under Employee Details section: ** Employee Name*** SSN/EIN Salary * Adjustments * Gross Salary * Dues 2.5% * Health * Pension 6% * 401K 1% * 401K 3% * Deferral Rate
            await expect(payrollPage.employeeNameHeader).toBeVisible();
            await expect(payrollPage.ssnEinHeader).toBeVisible();
            await expect(payrollPage.salaryHeader).toBeVisible();
            await expect(payrollPage.adjustmentsHeader).toBeVisible();
            await expect(payrollPage.grossSalaryHeader).toBeVisible();
            await expect(payrollPage.dues25Header).toBeVisible();
            await expect(payrollPage.healthHeader).toBeVisible();
            await expect(payrollPage.pension6Header).toBeVisible();
            await expect(payrollPage.k401_1Header).toBeVisible();
            await expect(payrollPage.k401_3Header).toBeVisible();
            await expect(payrollPage.deferralRateHeader).toBeVisible();
            // 4. Ensure the Job Title is displayed.
            await expect(payrollPage.getJobTitleLocator(payee_onboarding_data.employee.role_name)).toBeVisible();
            // 4. Ensure the Employee Name shows Legal First Name and Legal Last Name.
            await expect(payrollPage.getEmployeeFullNameLocator(expectedValues.fullName)).toBeVisible();
            // 4. Ensure the SSN / EIN header displays the correct number below it.
            await expect(payrollPage.getEmployeeSsnLocator(payee_onboarding_data.employee.ssn)).toBeVisible();
            // 4. Ensure the Salary header is displayed below the Total Gross Wages value.
            await expect(payrollPage.getWageAmountLocator(`$${expectedValues.baseRateAmount.toLocaleString()}`)).toBeVisible();
            // 4. Ensure the Adjustments header is displayed below the $0 value (if no adjustments).
            await expect(payrollPage.getTextLocator("$0")).toBeVisible();
            // 4. Ensure the Gross Salary header is displayed below the Total Gross Wages value.
            await expect(payrollPage.getWageAmountLocator(expectedValues.grossWages)).toBeVisible();
            // 4. Ensure the Dues 2.5% header is displayed below the AEA Dues value.
            await expect(payrollPage.getDeductionAmountLocator(expectedValues.aeaDues)).toBeVisible();
            // 4. Ensure the Health header is displayed below the AEA Health value.
            await expect(payrollPage.getDeductionAmountLocator(expectedValues.aeaHealth)).toBeVisible();
            // 4. Ensure the Pension header is displayed below the AEA Pension value.
            await expect(payrollPage.getWageAmountLocator(expectedValues.aeaPension)).toBeVisible();
            // 4. Ensure the 401K 1% header is displayed below the 401K value, and Ensure that if  Salary Rate is entered, 1% of it is correctly calculated.
            await expect(payrollPage.getDeductionAmountLocator(expectedValues.k401ContributionAmount)).toBeVisible();
            // 4. Ensure the 401K 3% header is displayed below the 401K value, and Ensure that if Gross Salary is entered, Minimum of 3% of its gross is correctly calculated.
            await expect(payrollPage.getDeductionAmountLocator(expectedValues.aea401k)).toBeVisible();
            // 4. Ensure the Deferral Rate 401k percentage is displayed.
            await expect(page.getByText(payee_onboarding_data.employee.k401_contribution)).toBeVisible();
            // 4. Ensure the Job title Total is displayed below the employee details
            await expect(page.getByText(`${payee_onboarding_data.employee.job_title} Total`)).toBeVisible();
            // 4. Ensure the Grand Total shows the correct calculated values.
            await expect(payrollPage.getTextLocator("Grand Total")).toBeVisible();
            // 4. Ensure the Submit Report button is displayed.
            await expect(payrollPage.submitReportButton).toBeVisible();
            await payrollPage.submitReportButton.click();
            // 5. Ensure the Union Name, Union Department, Employee Count, and Status (submitted) are displayed.
            await expect(page.getByText(payee_onboarding_data.employee.union)).toBeVisible();
            await expect(payrollPage.getDepartmentLocator("AEA")).toBeVisible();
            await expect(page.getByText(`${expectedValues.payeesCount} Employees`)).toBeVisible();
            await expect(payrollPage.statusSubmittedText).toBeVisible();
            // 5. Ensure the View Report button is displayed.
            await expect(payrollPage.viewReportButton).toBeVisible();
            await expect(payrollPage.viewReportButton).toBeEnabled();
        });
});