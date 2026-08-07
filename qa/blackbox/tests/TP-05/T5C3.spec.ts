import { test, expect } from "../../utils";
import {
  EmployeeLoanoutPayrollCalculation,
  timelinePayrollPage,
  verifyPayrollLabels,
} from "../spec_utils/payrollUtils";

test.describe("Payroll table > Payroll > Vendors & Contractors table payroll calculation", () => {
  test(
    "Payroll table > Payroll > Vendors & Contractors table payroll calculation",
    { tag: ["@CASE_T5C3", "@PLAN_TP-05", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const expectedValues =
        EmployeeLoanoutPayrollCalculation.calculatePayrollValues();
      const payrollPage = await timelinePayrollPage(page);
      await payrollPage.clickNext();
      await expect(payrollPage.allPayeesLabel).toBeVisible();
      await payrollPage.clickExpandAll();
      // 4. Ensure the “Vendors & Contractors” stepper stage is enabled and currently active.
      await expect(payrollPage.payContractorsVendorsStepper).toBeEnabled();
      await expect(payrollPage.payContractorsVendorsStepper).toHaveClass(
        /active|selected/i,
      );
      // 4. Ensure the "Vendors & Contractors" header text is displayed above the table.
      await expect(payrollPage.vendorsContractorsListHeader).toBeVisible();
      // 4. Ensure the labels are displayed below the header "Type: Regular Payroll, Pay Frequency: Weekly, Pay Period: Mon DD - Mon DD, YYYY, Check Date: Day.Mon DD, YYYY"
      await verifyPayrollLabels(payrollPage);
      // 4. Ensure the "+ Invite Payee" button is displayed and enabled.
      await expect(payrollPage.invitePayeeButton).toBeVisible();
      await expect(payrollPage.invitePayeeButton).toBeEnabled();
      // 4. Ensure the All Third Parties(N) label shows the correct number of payees above the list.
      await expect(payrollPage.allPayeesLabel).toBeVisible();
      await expect(
        payrollPage.getAllThirdPartiesLabelLocator(
          expectedValues.thirdPartyCount,
        ),
      ).toBeVisible();
      // 4. Ensure the checkbox is unchecked, and the following headers are displayed: Name, Total Pay and Reimbursements.
      await expect(payrollPage.contractorCheckbox).not.toBeChecked();
      await expect(payrollPage.nameHeader).toBeVisible();
      await expect(payrollPage.totalPayHeader).toBeVisible();
      await expect(payrollPage.contractorReimbursementsHeader).toBeVisible();
      // 4. Ensure the Name column displays the Entity Name and the "Agent" label.
      await expect(
        payrollPage.getEntityNameLocator(expectedValues.agentAgencyName),
      ).toBeVisible();
      await expect(payrollPage.agentTypeLabel).toBeVisible();
      // 8. Ensure that under Total Pay, the Agent Fee amount is displayed, including the Employee Name and the Agent Fee value.
      await expect(payrollPage.agentTotalPayAmount).toHaveValue(
        expectedValues.agentFeeAmount.toFixed(2),
      );
      await expect(
        payrollPage.getEmployeeNameInTotalPayLocator(expectedValues.fullName),
      ).toBeVisible();
      // 4. Ensure Manager row - Entity Name and "Manager" label
      await expect(
        payrollPage.getEntityNameLocator(expectedValues.managerAgencyName),
      ).toBeVisible();
      await expect(payrollPage.managerTypeLabel).toBeVisible();
      await expect(payrollPage.managerTotalPayAmount).toHaveValue(
        expectedValues.managerFeeAmount.toFixed(2),
      );
      await expect(
        payrollPage.getEmployeeNameInTotalPayLocator(expectedValues.fullName),
      ).toBeVisible();
      // 8. Ensure the Reimbursements column displays “-” when no reimbursements exist.
      await expect(payrollPage.noReimbursementText).toBeVisible();
    },
  );
});
