import { test, expect, LoginPage } from "../../utils";
import {
  companyDetailsSubmission,
  verify_linkBankAccount,
} from "../spec_utils/dashboardUtils";

test.describe("Link Bank Account Config", () => {
  test(
    "Link Bank Account Config",
    { tag: ["@CASE_T3C3", "@PLAN_TP-03", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      const navigationSupport = await loginPage.login("admin");
      const dashboardPage =
        await navigationSupport.navigateToDashboardPage(page);
      await companyDetailsSubmission(dashboardPage);
      await dashboardPage.bankAccountStartButton();
      await dashboardPage.selectRandomBankOption();
      // Assertion 4: Ensure the following fields are auto-populated and disabled : Bank Name, Routing Number (ACH) and Routing Number (Wire)
      await expect(dashboardPage.bankNameInput).toBeDisabled();
      await expect(dashboardPage.bankNameInput).not.toHaveValue("");
      await expect(dashboardPage.routingNumberACHInput).toBeDisabled();
      await expect(dashboardPage.routingNumberACHInput).not.toHaveValue("");
      await expect(dashboardPage.routingNumberWireInput).toBeDisabled();
      await expect(dashboardPage.routingNumberWireInput).not.toHaveValue("");
      await dashboardPage.fillAccountNumbers();
      // Assertion 6: Enter the same account number in Account number and Confirm Account Number fields
      const { accountNumber, confirmAccountNumber } =
        await dashboardPage.verifyBankAccountFields();
      expect(accountNumber).toBe(confirmAccountNumber);
      await dashboardPage.selectAccountType();
      // Assertion 7: Ensure the Account type is selected (either Checking and Savings)
      expect(await dashboardPage.accountTypeCombobox.inputValue()).toMatch(
        /(Checking|Savings)/,
      );
      await dashboardPage.authorizeAndSave();
      await dashboardPage.clickSaveButton();
      // Assertion 9: Ensure the bank details are saved and the button state changes to 'View Form' and the 'Completed' state displays
      expect(await dashboardPage.verifyLinkBankAccountStatus()).toBeTruthy();
      await verify_linkBankAccount({});
    },
  );
});
