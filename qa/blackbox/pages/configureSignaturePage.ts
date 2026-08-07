import { Page } from "@playwright/test";

export class ConfigureSignaturePage {
  constructor(private page: Page) {}

  async selectCompany() {
    const companyCombobox = this.page.getByRole("combobox").first();
    await companyCombobox.click();

    const allCompaniesOption = this.page.locator(
      '[role="option"]:has-text("All Companies")',
    );
    if ((await allCompaniesOption.count()) > 0) {
      await allCompaniesOption.click();
      await companyCombobox.click();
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
  }

  async navigateToForm() {
    await this.page.locator('text="Configure Signatures"').click();
    await this.page
      .locator('text="Configure Signatures"')
      .locator("xpath=../..")
      .getByRole("button", { name: "Start" })
      .click();
  }

  async getFormElements() {
    return {
      header: this.page.locator('text="Configure Signatures"').first(),
      uploadButton: this.page.locator('button:has-text("Upload")').first(),
      saveButton: this.page.locator('button:has-text("Save")'),
      singleRadio: this.page.getByRole("radio", { name: "Single" }),
      doubleRadio: this.page.getByRole("radio", { name: "Double" }),
    };
  }

  async selectDoubleOption() {
    await this.page.getByRole("radio", { name: "Double" }).click();
  }
}
