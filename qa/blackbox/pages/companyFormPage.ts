import { Page } from "@playwright/test";

export class CompanyFormPage {
  constructor(private page: Page) {}

  async clickCompleteButton() {
    await this.page.locator('button:has-text("Complete")').click();
    await this.page.waitForTimeout(2000);
  }

  async getFormFields() {
    return await this.page.locator("input, select, textarea").all();
  }

  async getDropdowns() {
    return await this.page.locator('[role="combobox"]').all();
  }

  async getDropdownOptions(dropdownIndex: number) {
    const dropdowns = await this.getDropdowns();
    if (dropdowns[dropdownIndex]) {
      await dropdowns[dropdownIndex].click();
      await this.page.waitForTimeout(1000);
      const options = await this.page
        .locator('[role="option"]')
        .allTextContents();
      await this.page.keyboard.press("Escape");
      await this.page.waitForTimeout(500);
      return options;
    }
    return [];
  }

  async getComboboxCount() {
    return await this.page.locator('[role="combobox"]').count();
  }
}
