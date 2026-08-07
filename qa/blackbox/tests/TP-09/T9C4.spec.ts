import { test, expect, LoginPage, SuperAdminPage } from "../../utils";

test.describe("Super Admin - Payroll Review and Approval scenario", () => {
    test(
        "T9C5 - Super Admin approves payroll and verifies payees table",
        { tag: ["@CASE_T9C4", "@PLAN_TP-08", "@PRIORITY_BLOCKER"] },
        async ({ page }) => {
            const loginPage = new LoginPage(page);
            const navigationSupport = await loginPage.login("superadmin");
            await navigationSupport.navigateToDashboardPage(page);
            const superAdminPage = new SuperAdminPage(page);
            await superAdminPage.navigateToPayrollsPage();
            await superAdminPage.clickCompanyName();
            await superAdminPage.clickApprovePayrollButton();
            // 5. Ensure the dialog opens with the following header displayed "Approve Payroll Run" and the following text is displayed on the dialog "Ready to Approve. This action will mark the payroll as approved and enable payment processing."
            // Once approved, you’ll be able to process individual payments to all payees in this payroll run.This action cannot be undone."
            const dialog = superAdminPage.approvePayrollDialog();
            await expect(dialog).toBeVisible();
            await expect(dialog.getByText("Approve Payroll Run")).toBeVisible();
            await expect(dialog.getByText("Ready to Approve")).toBeVisible();

            await expect(
                dialog.getByText(
                    "This action will mark the payroll as approved and enable payment processing."
                )
            ).toBeVisible();

            await expect(
                dialog.getByText(
                    "Once approved, you’ll be able to process individual payments to all payees in this payroll run. This action cannot be undone."
                )
            ).toBeVisible();
            // 5. Ensure the "Approve Payroll" and "Cancel" buttons are displayed on the dialog.
            await expect(superAdminPage.approvePayrollConfirmButton()).toBeVisible();
            await expect(superAdminPage.cancelApprovePayrollButton()).toBeVisible();
            await superAdminPage.confirmApprovePayroll();
            // 6. Ensure the Payroll details got approved and the following details are displayed. 
            // Ensure the table header displays as "Payroll Run #N" (with desired Payroll Id")
            await expect(
                superAdminPage.payrollRunHeader()
            ).toBeVisible();
            // Below that the frequency of Payroll and its pay period is displayed with the Approved state label. (Example : "Weekly • Feb 16 - Feb 22, 2026 Approved") 
            await expect(
                superAdminPage.approvedPayrollInfo()
            ).toBeVisible();
            // Ensure the table displays the following column headers "Payee, Type, Status, Net Pay and Action"
            const headers = ["Payee", "Type", "Status", "Net Pay", "Action"];
            for (const header of headers) {
                await expect(superAdminPage.tableHeader(header)).toBeVisible();
            }
            // Ensure the 'Action' column displays the 'Pay Now' status.and the Status column displays the 'Pending' status.
            const firstRow = superAdminPage.firstPayeeRow();
            await expect(firstRow.getByText("Pending")).toBeVisible();
            await expect(firstRow.getByText("Pay Now")).toBeVisible();
        }
    );
});
