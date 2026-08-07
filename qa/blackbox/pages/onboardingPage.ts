import { Page } from "@playwright/test";

export class OnboardingPage {
  constructor(private page: Page) {}

  async selectCompany() {
    await this.page.getByRole("combobox").first().click();
    await this.page.waitForTimeout(1000);

    const allCompaniesOption = this.page.locator(
      '[role="option"]:has-text("All Companies")',
    );
    if ((await allCompaniesOption.count()) > 0) {
      await allCompaniesOption.click();
      await this.page.waitForTimeout(1000);
      await this.page.getByRole("combobox").first().click();
      await this.page.waitForTimeout(1000);
    }

    const specificCompany = this.page.locator('[role="option"]').first();
    await specificCompany.click();
    await this.page.waitForLoadState("networkidle");
  }

  async getPageElements() {
    return {
      userGreeting: this.page.locator("text=/Hi, .+!/"),
      tasksSection: this.page.locator(
        'text="You have some tasks that need your attention."',
      ),
      completionPercentage: this.page
        .locator(String.raw`text=/\d+% completed/i`)
        .first(),
      tasksHeader: this.page.locator('text="Tasks"'),
      completionMessage: this.page.locator(
        'text="Please complete all required sections before submission."',
      ),
    };
  }

  async getOnboardingTasks() {
    return [
      "Complete Company Details",
      "Link Bank Account",
      "Configure Signatures",
      "Set Up Unions",
      "Customize Your Chart of Accounts",
      "Invite Other Payroll Admins",
      "Onboard People and Organizations",
    ];
  }

  async getTaskStatuses() {
    return {
      partiallyCompleted: this.page.locator('text="Partially Completed"'),
      notStarted: this.page.locator('text="Not Started"').first(),
    };
  }

  async getTaskDescriptions() {
    return {
      essential: this.page.locator("text=/Ensure all essential/i"),
      production: this.page.locator("text=/Provide your production/i"),
      payees: this.page.locator("text=/Add payees to your team/i"),
    };
  }
}
