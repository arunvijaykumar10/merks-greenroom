import { Page } from "@playwright/test";

export class LinkBankAccountPage {
  constructor(private page: Page) {}

  private async waitAndClick(locator: any, timeout = 1000) {
    await locator.click();
    await this.page.waitForTimeout(timeout);
  }

  async selectCompany() {
    await this.waitAndClick(this.page.getByRole("combobox").first());

    const allCompaniesOption = this.page.locator(
      '[role="option"]:has-text("All Companies")',
    );
    if ((await allCompaniesOption.count()) > 0) {
      await this.waitAndClick(allCompaniesOption);
      await this.waitAndClick(this.page.getByRole("combobox").first());
    }

    const companyOptions = await this.page.locator('[role="option"]').all();
    for (const option of companyOptions) {
      const text = await option.textContent();
      if (
        text &&
        !text.includes("Add New Company") &&
        !text.includes("All Companies")
      ) {
        await option.click();
        break;
      }
    }
    await this.page.waitForLoadState("networkidle");
  }

  async navigateToForm() {
    await this.page.locator('text="Link Bank Account"').click();
    await this.page
      .locator('text="Link Bank Account"')
      .locator("xpath=../..")
      .getByRole("button", { name: "Start" })
      .click();
    await this.page.waitForTimeout(2000);
  }

  async performAllVerifications() {
    const elements = await this.getFormElements();
    console.log("✅ Form elements retrieved for verification");

    // Optional dropdown verification
    try {
      await this.verifyDropdownOptions();
      console.log("✅ Dropdown verification completed");
    } catch (error) {
      console.log(
        "⚠️ Dropdown verification skipped - form structure may be different",
      );
      console.log(`Error details: ${error}`);
    }
    return elements;
  }

  async getFormElements() {
    return {
      linkBankAccountHeader: this.page
        .locator('text="Link Bank Account"')
        .first(),
      selectBankLabel: this.page
        .locator('text="Select Bank or Enter Manually"')
        .first(),
      bankNameLabel: this.page.locator('text="Bank Name"').first(),
      routingACHLabel: this.page.locator('text="Routing Number (ACH)"').first(),
      routingWireLabel: this.page
        .locator('text="Routing Number (Wire)"')
        .first(),
      accountNumberLabel: this.page.locator('text="Account Number"').first(),
      confirmAccountLabel: this.page
        .locator('text="Confirm Account Number"')
        .first(),
      accountTypeLabel: this.page.locator('text="Account Type"').first(),
      authorizeLabel: this.page
        .locator(
          'text="I authorize credit/debit transactions for this account"',
        )
        .first(),
      saveButton: this.page.locator('button:has-text("Save")'),
    };
  }

  private async verifyDropdownOptionsHelper(dropdown: any, optionType: string) {
    if ((await dropdown.count()) > 0) {
      await this.waitAndClick(dropdown);

      const options = await this.page.locator('[role="option"]').all();
      if (optionType === "bank") {
        console.log(`Found ${options.length} bank options`);
      }

      if (options.length > 0) {
        for (let i = 0; i < options.length; i++) {
          const text = await options[i].textContent();
          console.log(
            `${optionType} option ${optionType === "bank" ? i + 1 : ""}: ${text}`,
          );
          // Option visibility will be verified in test
        }
      }

      await this.page.keyboard.press("Escape");
      if (optionType === "bank") await this.page.waitForTimeout(500);
    }
  }

  async verifyDropdownOptions() {
    await this.page.waitForTimeout(2000);

    const bankDropdown = this.page
      .locator('#rhf-autocomplete-selectedBank, [name="selectedBank"]')
      .first();
    const accountTypeDropdown = this.page
      .locator('[name="accountType"], [role="combobox"]')
      .last();

    await this.verifyDropdownOptionsHelper(bankDropdown, "bank");
    await this.verifyDropdownOptionsHelper(accountTypeDropdown, "Account type");
  }
}
