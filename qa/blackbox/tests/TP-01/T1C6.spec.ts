import { test, expect, LoginPage, LinkBankAccountPage } from "../../utils";

test.describe("Link Bank Account Form Workflow", () => {
  test(
    "Link bank account form basic view",
    { tag: ["@CASE_T1C6", "@PLAN_TP-01", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      const linkBankPage = new LinkBankAccountPage(page);

      // 1. Navigate to the Link Bank Account form
      await loginPage.login();
      await linkBankPage.selectCompany();
      await linkBankPage.navigateToForm();

      const elements = await linkBankPage.getFormElements();

      // 2. Verify the page title
      await expect(elements.linkBankAccountHeader).toHaveText(
        "Link Bank Account",
      );

      // 3. Verify the subheader text
      const subheaderText =
        "Provide your production bank account info. We'll use this account to debit for wages, taxes, union assessments, and your Greenroom fee.";
      await expect(page.locator("text=" + subheaderText).first()).toBeVisible();

      // 4. Confirm form fields and elements are displayed
      await expect(elements.selectBankLabel).toBeVisible(); // Select Bank or Enter Manually (dropdown)
      await expect(elements.bankNameLabel).toBeVisible(); // Bank Name
      await expect(elements.routingACHLabel).toBeVisible(); // Routing Number (ACH)
      await expect(elements.routingWireLabel).toBeVisible(); // Routing Number (Wire)
      await expect(elements.accountNumberLabel).toBeVisible(); // Account Number
      await expect(elements.confirmAccountLabel).toBeVisible(); // Confirm Account Number
      await expect(elements.accountTypeLabel).toBeVisible(); // Account Type * (dropdown)
      await expect(elements.authorizeLabel).toBeVisible(); // Checkbox: "I authorize credit/debit transactions for this account"
      await expect(elements.saveButton).toBeVisible(); // Save button

      // 5. Click on the Select Bank or Enter Manually dropdown
      await page
        .locator('#rhf-autocomplete-selectedBank, [name="selectedBank"]')
        .first()
        .click();

      const expectedBankOptions = [
        "City National Bank",
        "Flagstar",
        "Customers",
        "Bank of America",
        "Wells Fargo",
        "Chase",
        "Enter Manually",
      ];

      for (const expectedOption of expectedBankOptions) {
        await expect(
          page.locator(`[role="option"]:has-text("${expectedOption}")`),
        ).toBeVisible();
      }

      // 6. Click on the Account Type dropdown
      await page
        .locator('[name="accountType"], [role="combobox"]')
        .last()
        .click();

      const expectedAccountTypes = ["Checking", "Savings"];

      for (const expectedType of expectedAccountTypes) {
        await expect(
          page.locator(`[role="option"]:has-text("${expectedType}")`),
        ).toBeVisible();
      }
    },
  );
});
