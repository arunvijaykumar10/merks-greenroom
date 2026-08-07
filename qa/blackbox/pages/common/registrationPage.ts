import { Page } from "@playwright/test";

export class RegistrationPage {
  constructor(private page: Page) {}

  async navigateToRegistration() {
    await this.page.goto(process.env.REGISTRATION_URL!);
  }

  async getPageElements() {
    return {
      registrationHeader: this.page.locator('text="Registration"'),
      companyInfoSection: this.page.locator('text="Company Information"'),
      userInfoSection: this.page.locator('text="User Information"'),
      entityNameField: this.page.locator('[name="entity_name"]'),
      firstNameField: this.page.locator('[name="first_name"]'),
      lastNameField: this.page.locator('[name="last_name"]'),
      emailField: this.page.locator('[name="email_address"]'),
      passwordField: this.page.locator('[name="password"]'),
      confirmPasswordField: this.page.locator('[name="confirm_password"]'),
      termsCheckbox: this.page.locator('[name="terms_and_conditions"]'),
      privacyCheckbox: this.page.locator('[name="privacy_policy"]'),
      registerButton: this.page.locator('button:has-text("Register")'),
      returnToSignInLink: this.page.locator('text="Return to sign in"'),
    };
  }

  async clickEntityTypeDropdown() {
    await this.page.locator("#rhf-autocomplete-entity_type").click();
  }

  async getEntityTypeOptions() {
    return await this.page.locator('[role="option"]').allTextContents();
  }

  async clickRoleTitleDropdown() {
    await this.page.locator("body").click();
    await this.page.waitForTimeout(500);
    await this.page.locator("#rhf-autocomplete-roles").click();
  }

  async getRoleTitleOptions() {
    return await this.page.locator('[role="option"]').allTextContents();
  }

  async clickReturnToSignIn() {
    await this.page.locator('text="Return to sign in"').click();
  }

  async getCurrentUrl() {
    return this.page.url();
  }
}
