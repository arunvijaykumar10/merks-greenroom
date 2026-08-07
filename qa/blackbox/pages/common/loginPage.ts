import { Page } from "@playwright/test";
import { NavigationSupport } from "../../support/navigationSupport";

export class LoginPage {
  constructor(private page: Page) {}

  async login(userType: string = "admin") {
    const username =
      userType === "superadmin"
        ? process.env.SUPER_ADMIN
        : process.env.TEST_USERNAME;

    const password =
      userType === "superadmin"
        ? process.env.SUPER_PASSWORD
        : process.env.TEST_PASSWORD;
    if (!username || !password) {
      throw new Error(`Missing credentials for ${userType} login`);
    }
    await this.page.goto(process.env.LOGIN_URL!);

    await this.page
      .getByRole("textbox", { name: "Email address" })
      .fill(username);
    await this.page.getByRole("textbox", { name: "Password" }).fill(password);
    await this.page.getByRole("button", { name: "Sign in" }).click();
    await this.page.waitForLoadState("networkidle");
    return new NavigationSupport(this.page);
  }

  async navigateToLogin() {
    await this.page.goto(process.env.LOGIN_URL!);
  }

  async getPageElements() {
    return {
      signInHeader: this.page.locator("text=/sign in/i").first(),
      emailField: this.page.getByRole("textbox", { name: /email/i }),
      passwordField: this.page.getByRole("textbox", { name: /password/i }),
      signInButton: this.page.getByRole("button", { name: /sign in/i }),
      forgotPasswordLink: this.page.locator("text=/forgot password/i").first(),
      registerLink: this.page.locator("text=/get started|register/i").first(),
    };
  }

  async getPasswordVisibilityToggle() {
    const passwordToggle = this.page
      .locator('button[aria-label*="password"], [data-testid*="visibility"]')
      .first();
    return (await passwordToggle.count()) > 0 ? passwordToggle : null;
  }

  async fillCredentials(username: string, password: string) {
    await this.page.getByRole("textbox", { name: "Email address" }).fill(username);
    await this.page.getByRole("textbox", { name: "Password" }).fill(password);
  }

  async clickSignIn() {
    await this.page.getByRole("button", { name: "Sign in" }).click();
    await this.page.waitForLoadState("networkidle");
  }
}
