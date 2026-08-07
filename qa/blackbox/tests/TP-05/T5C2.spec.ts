import { test, expect } from "../../utils";
import {
  EmployeeLoanoutPayrollCalculation,
  timelinePayrollPage,
  verifyPayrollLabels,
} from "../spec_utils/payrollUtils";

test.describe("Payroll table > Employees & Loanouts payroll calculation", () => {
  test(
    "Payroll table > Employees & Loanouts payroll calculation",
    { tag: ["@CASE_T5C2", "@PLAN_TP-05", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const expectedValues =
        EmployeeLoanoutPayrollCalculation.calculatePayrollValues();
      const payrollPage = await timelinePayrollPage(page);
      await payrollPage.clickExpandAll();
      // 5. Ensure the “Employees & Loanouts” stepper stage is enabled and currently active.
      await expect(payrollPage.employeesLoanoutsStepper).toBeVisible();
      await expect(payrollPage.employeesLoanoutsStepper).toBeEnabled();
      await expect(payrollPage.employeesLoanoutsStepper).toHaveClass(
        /active|selected/i,
      );
      // 5. Ensure the "Employees & Loanouts" header text is displayed above the table.
      await expect(payrollPage.employeesLoanoutsHeader).toBeVisible();
      // 5. Ensure the labels are displayed below the header "Type: Regular Payroll Pay Frequency: Weekly, Pay Period: Mon DD - Mon DD, YYYY, Check Date: Day.Mon DD, YYYY"
      await verifyPayrollLabels(payrollPage);
      // 5. Ensure the "+ Add Worker" button is displayed and enabled.
      await expect(payrollPage.addWorkerButton).toBeVisible();
      await expect(payrollPage.addWorkerButton).toBeEnabled();
      // 5. Ensure the "EMPLOYEES N Payees" label shows the correct number of payees.
      await expect(payrollPage.employeesPayeesLabel).toBeVisible();
      // 5. Ensure the checkbox is unchecked, and the following headers are displayed: Name, Rate, Hours(s) Worked, Increments, Total Gross Wages, Deductions, Allowances, Reimbursements and Total Reimb & Allowances
      await expect(payrollPage.employeeCheckbox).not.toBeChecked();
      await expect(payrollPage.nameHeader).toBeVisible();
      await expect(payrollPage.rateHeader).toBeVisible();
      await expect(payrollPage.hoursWorkedHeader).toBeVisible();
      await expect(payrollPage.incrementsHeader).toBeVisible();
      await expect(payrollPage.totalGrossWagesHeader).toBeVisible();
      await expect(payrollPage.deductionsHeader).toBeVisible();
      await expect(payrollPage.allowancesHeader).toBeVisible();
      await expect(payrollPage.reimbursementsHeader).toBeVisible();
      await expect(payrollPage.totalReimbAllowancesHeader).toBeVisible();
      await expect(payrollPage.addWorkerButton).toBeVisible();
      // 6. Ensure the Name column includes: Legal First Name, Legal Last Name, “Employee” text, and Union name displayed on the Name column.
      await expect(
        payrollPage.getFirstNameLocator(expectedValues.firstName),
      ).toBeVisible();
      await expect(
        payrollPage.getLastNameLocator(expectedValues.lastName),
      ).toBeVisible();
      await expect(payrollPage.employeeTypeText).toBeVisible();
      await expect(
        payrollPage.getUnionLocator(expectedValues.union),
      ).toBeVisible();
      // 6. Ensure Under Rate, ensure the employee’s Payment Rate shows the correct Amount and Per Period.
      await expect(
        payrollPage.getRateAmountLocator(expectedValues.baseRateAmount),
      ).toBeVisible();
      await expect(
        payrollPage.getPerPeriodLocator(expectedValues.perPeriod),
      ).toBeVisible();
      // 6. Ensure the default Hours(s) Worked value is 40.
      const hoursWorkedVal = await payrollPage.hoursWorkedValue
        .first()
        .inputValue();
      expect(hoursWorkedVal).toEqual("40");
      // 6. Ensure Under Increments, ensure the employee's Increment Type and Increment Amount are displayed.
      await expect(
        payrollPage.getIncrementTypeLocator(expectedValues.firstIncrementType),
      ).toBeVisible();
      await expect(
        payrollPage.getIncrementAmountLocator(
          expectedValues.firstIncrementAmount,
        ),
      ).toBeVisible();
      await expect(
        payrollPage.getIncrementTypeLocator(expectedValues.secondIncrementType),
      ).toBeVisible();
      await expect(
        payrollPage.getIncrementAmountLocator(
          expectedValues.secondIncrementAmount,
        ),
      ).toBeVisible();
      // 6. Ensure Total Gross Wages is correctly calculated: (40 hrs × Employee Rate per hour) Plus Increments and The result must match the Total Gross Wages displayed.
      await expect(
        payrollPage.getGrossWagesLocator(expectedValues.grossWages),
      ).toBeVisible();
      // 6. Ensure Agent Fee = (performance fee %) of Total Gross Wages - Dues - 401k
      await expect(payrollPage.aea401kLabel).toBeVisible();
      await expect(
        payrollPage.getAea401kAmountLocator(expectedValues.aea401k),
      ).toBeVisible();
      // 6. Ensure Manager Fee = (performance fee %) of (Total Gross Wages - Dues - 401k). Note: Agent fee and Manager fee calculation are equally shared from Gross Wages
      await expect(payrollPage.managerFeeLabel).toBeVisible();
      await expect(
        payrollPage.getManagerFeeAmountLocator(expectedValues.managerFee),
      ).toBeVisible();
      await expect(payrollPage.agentFeeLabel).toBeVisible();
      await expect(
        payrollPage.getAgentFeeAmountLocator(expectedValues.agentFee),
      ).toBeVisible();
      // 6. Ensure Allowances displays the correct Category and Amount.
      await expect(payrollPage.allowancesHeader).toBeVisible();
      await expect(
        payrollPage.getAllowanceAmountLocator(expectedValues.allowanceAmount),
      ).toBeVisible();
      // 6. Ensure If no reimbursements exist, ensure + Reimbursement is displayed.
      await expect(payrollPage.addReimbursementButton.first()).toBeVisible();
      // 6. Ensure Total Reimb & Allowances = Allowances + Reimbursements.
      await expect(
        payrollPage.getTotalReimbAllowancesLocator(
          expectedValues.totalReimbAndAllowances,
        ),
      ).toBeVisible();
    },
  );
});
