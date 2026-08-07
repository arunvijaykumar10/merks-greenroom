import { test, expect } from "../../utils";
import {
  EmployeeLoanoutPayrollCalculation,
  timelinePayrollPage,
  verifyPayrollLabels,
} from "../spec_utils/payrollUtils";
import { payee_onboarding_data } from "../spec_utils/mockdata";

test.describe("Payroll table > Payroll > Payroll Summary", () => {
  test(
    "Payroll table > Payroll > Payroll Summary validation",
    { tag: ["@CASE_T5C4", "@PLAN_TP-05", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const expectedValues =
        EmployeeLoanoutPayrollCalculation.calculatePayrollValues();
      const payrollPage = await timelinePayrollPage(page);
      await payrollPage.clickNext();
      await expect(payrollPage.allPayeesLabel).toBeVisible();
      await payrollPage.clickNext();
      // 4. Ensure the "Payroll Summary" stepper stage is enabled and currently active.
      await expect(payrollPage.payrollSummaryStepper).toBeVisible();
      await expect(payrollPage.payrollSummaryStepper).toHaveClass(
        /active|selected/i,
      );
      // 4. Ensure 'Payroll Details' is highlighted as active, adjacent tabs 'Union Reports' and 'Review Payroll' are visible.
      await expect(payrollPage.payrollDetailsStepper).toBeEnabled();
      await expect(payrollPage.unionReportsStepper).toBeVisible();
      await expect(payrollPage.reviewPayrollStepper).toBeVisible();
      // 4. Ensure the labels are displayed below the header "Type: Regular Payroll, Pay Frequency: Weekly, Pay Period: Mon DD - Mon DD, YYYY, Check Date: Day. Mon DD, YYYY"
      await verifyPayrollLabels(payrollPage);
      // 4. Ensure the following headers are displayed: Wages, Deduction/Addition, Taxes, Net Pay, Employer Fringe
      await expect(payrollPage.wagesHeader).toBeVisible();
      await expect(payrollPage.deductionAdditionHeader).toBeVisible();
      await expect(payrollPage.taxesHeader).toBeVisible();
      await expect(payrollPage.netPayHeader).toBeVisible();
      await expect(payrollPage.employerFringeHeader).toBeVisible();
      // 4. Ensure Under the Wages header, the following sub-headers are displayed: Type, Rate, Unit, Amount and Code.
      await expect(payrollPage.wagesTypeSubHeader).toBeVisible();
      await expect(payrollPage.wagesRateSubHeader).toBeVisible();
      await expect(payrollPage.wagesUnitSubHeader).toBeVisible();
      await expect(payrollPage.wagesAmountSubHeader).toBeVisible();
      await expect(payrollPage.wagesCodeSubHeader).toBeVisible();
      // 4. Ensure the Department text displays the employee's Union Name. (Ex: AEA)
      await expect(payrollPage.getDepartmentLocator("AEA")).toBeVisible();
      // 4. Ensure the Job Title text displays the employee's Job Title. (Ex: Actor)
      await expect(
        payrollPage.getJobTitleLocator(
          payee_onboarding_data.employee.role_name,
        ),
      ).toBeVisible();
      // 4. Ensure the employee's Legal First Name and Legal Last Name are displayed in the employee's card.
      await expect(
        payrollPage.getEmployeeFullNameLocator(expectedValues.fullName),
      ).toBeVisible();
      // 4. Ensure the employee's SSN number is displayed in the employee's card.
      await expect(
        payrollPage.getEmployeeSsnLocator(payee_onboarding_data.employee.ssn),
      ).toBeVisible();
      await payrollPage.clickExpandAll();
      // 6. Ensure the Salary - Rehearsal/Performance text displays the employee’s Rate in the Payroll Summary screen. Verify that the Increments values are displayed.
      await expect(
        payrollPage.getWageTypeLocator("Salary Rehearsal"),
      ).toBeVisible();
      await expect(
        payrollPage.getWageAmountLocator(
          `$${expectedValues.baseRateAmount.toLocaleString()}`,
        ),
      ).toBeVisible();
      await expect(
        payrollPage.getWageTypeLocator(expectedValues.firstIncrementType),
      ).toBeVisible();
      await expect(
        payrollPage.getWageAmountLocator(expectedValues.firstIncrementAmount),
      ).toBeVisible();
      await expect(
        payrollPage.getWageTypeLocator(expectedValues.secondIncrementType),
      ).toBeVisible();
      await expect(
        payrollPage.getWageAmountLocator(expectedValues.secondIncrementAmount),
      ).toBeVisible();
      // 6. Ensure the Deduction/Addition sub-headers display: Type, Amount and Code.
      await expect(payrollPage.deductionTypeSubHeader).toBeVisible();
      await expect(payrollPage.deductionAmountSubHeader).toBeVisible();
      await expect(payrollPage.deductionCodeSubHeader).toBeVisible();
      // 6. Ensure the Deduction/Addition section displays AEA Dues and corresponding value.
      await expect(
        payrollPage.getDeductionRowLocator("AEA-Dues"),
      ).toBeVisible();
      await expect(
        payrollPage.getDeductionAmountLocator(expectedValues.aeaDues),
      ).toBeVisible();
      // 6. Ensure the Deductions total amount is correct.
      await expect(
        payrollPage.getTotalDeductionsLocator(expectedValues.totalDeductions),
      ).toBeVisible();
      // 6. Additions Details are shown, with its desired Cost Codes correctly. The Additions total value should be equal to the allowances' total value.
      await expect(
        payrollPage.getDeductionRowLocator("Kit/Box Rental"),
      ).toBeVisible();
      await expect(
        payrollPage.getAdditionsTotalLocator(expectedValues.allowanceAmount),
      ).toBeVisible();
      // 6. Ensure the Payees Count matches the correct number of payees.
      await expect(
        payrollPage.getPayeesCountLocator("AEA", expectedValues.payeesCount),
      ).toBeVisible();
      // 6. Ensure the Deductions values (AEA-401k, Manager Fee, Agent Fee) are displayed.
      await expect(
        payrollPage.getDeductionRowLocator("AEA-401k"),
      ).toBeVisible();
      await expect(
        payrollPage.getDeductionAmountLocator(expectedValues.aea401k),
      ).toBeVisible();
      await expect(
        payrollPage.getDeductionRowLocator("Manager Fee"),
      ).toBeVisible();
      await expect(
        payrollPage.getDeductionAmountLocator(expectedValues.managerFee),
      ).toBeVisible();
      await expect(
        payrollPage.getDeductionRowLocator("Agent Fee"),
      ).toBeVisible();
      await expect(
        payrollPage.getDeductionAmountLocator(expectedValues.agentFee),
      ).toBeVisible();
      // 6. Ensure the following headers display under "Taxes" header: Type, Amount.
      await expect(payrollPage.taxesTypeSubHeader).toBeVisible();
      await expect(payrollPage.taxesAmountSubHeader).toBeVisible();
      // 6.Ensure the following headers are displayed under the Taxes header: Social Security Tax, Medicare, Additional Medicare, New York Paid Family Leave Insurance, Federal Income Tax New York State Tax, New York SDI
      await expect(payrollPage.socialSecurityTaxLabel).toBeVisible();
      await expect(payrollPage.medicareLabel).toBeVisible();
      await expect(payrollPage.additionalMedicareLabel).toBeVisible();
      await expect(payrollPage.nyPaidFamilyLeaveLabel).toBeVisible();
      await expect(payrollPage.federalIncomeTaxLabel).toBeVisible();
      await expect(payrollPage.nyStateTaxLabel).toBeVisible();
      await expect(payrollPage.nySdiLabel).toBeVisible();
      // 6. Ensure the correct Total Tax calculation is displayed under Taxes total.
      const taxesTotal = await payrollPage.getTotalTaxesAmount();
      expect(taxesTotal).toEqual(expectedValues.totalTaxes);
      // 6. Ensure the Net Pay Amount header is displayed.
      await expect(payrollPage.netPayAmountSubHeader).toBeVisible();
      // 6. Ensure the Net Pay is calculated as: Total Gross Wages + Additions - Deductions - Taxes - child Trust (if Child trust enabled).
      await expect(
        payrollPage.getNetPayLocator(expectedValues.netPay),
      ).toBeVisible();
      // 6. Ensure the Employer Fringe section displays: Type and Amount column headers.
      await expect(payrollPage.employerFringeTypeSubHeader).toBeVisible();
      await expect(payrollPage.employerFringeAmountSubHeader).toBeVisible();
      // 6. Ensure AEA Pension Wages are calculated as 6% of the taxable wages.
      await expect(
        payrollPage.getEmployerFringeTypeLocator("AEA-Pension"),
      ).toBeVisible();
      await expect(
        payrollPage.getWageAmountLocator(expectedValues.aeaPension),
      ).toBeVisible();
      // 6. Ensure the GreenRoom Fee = Total Gross Wages × 0.5%.
      await expect(
        payrollPage.getEmployerFringeTypeLocator("Greenroom fee"),
      ).toBeVisible();
      await expect(
        payrollPage.getWageAmountLocator(expectedValues.greenroomFee),
      ).toBeVisible();
      // 7. Ensure the Department section shows 'Vendors' header.
      await expect(payrollPage.getDepartmentLocator("Vendors")).toBeVisible();
      // 8. Ensure the GreenRoom Fee for the Vendor is calculated as Total Gross Wages × 0.5%.
      await expect(
        payrollPage.getEntityNameLocator(expectedValues.agentAgencyName),
      ).toBeVisible();
      await expect(
        payrollPage.getEmployerFringeTypeLocator("Greenroom fee"),
      ).toBeVisible();
      await expect(
        payrollPage.getWageAmountLocator(expectedValues.vendorGreenroomFee),
      ).toBeVisible();
      // 9. Ensure the Manager Name and Entity Name are displayed, along with the Net Pay and Greenroom fee under the Manager's payroll breakdown.
      await expect(
        payrollPage.getEntityNameLocator(expectedValues.managerAgencyName),
      ).toBeVisible();
      // 9. Ensure the GreenRoom Fee for the Manager is calculated as Total Gross Wages × 0.5%.
      await expect(
        payrollPage.getWageAmountLocator(expectedValues.managerGreenroomFee),
      ).toBeVisible();
      // 10. Ensure 'SUMMARY' header is displayed.
      await expect(payrollPage.summaryHeader).toBeVisible();
      // 10. Ensure that each payee category is displayed with its correct header Count. (Ex: Employees (1 Payees), Vendors (2 Payees))
      await expect(
        payrollPage.getPayeeCategoryLocator(
          "Employees",
          expectedValues.payeesCount,
        ),
      ).toBeVisible();
      await expect(
        payrollPage.getPayeeCategoryLocator(
          "Vendors",
          expectedValues.thirdPartyCount,
        ),
      ).toBeVisible();
      // 10. Ensure the Vendor details show correct values under Fee and GreenRoom Fee totals.
      await expect(payrollPage.vendorFee).toBeVisible();
      await expect(payrollPage.vendorGreenroomFee).toBeVisible();
      await expect(
        payrollPage.getWageAmountLocator(expectedValues.totalVendorFee),
      ).toBeVisible();
      await expect(
        payrollPage.getWageAmountLocator(
          expectedValues.totalVendorGreenroomFee,
        ),
      ).toBeVisible();
    },
  );
});
