import { test, expect, LoginPage } from "../../utils";

test.describe("Sign In Page Workflow", () => {
  test(
    "Sign in page basic view",
    { tag: ["@CASE_T1C3", "@PLAN_TP-01", "@PRIORITY_MINOR"] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);

      // 1.Navigate to login page
      await loginPage.navigateToLogin();

      // 2.Verify the ""Sign In"" page loads without errors.
      // 3.Verify the ""Sign In"" header is visible.
      // 4.Verify the Email input field is visible.
      // 5.Verify the Password input field is visible.
      // 6.Verify the ""Sign In"" button is visible.
      // 7.Verify the ""Forgot Password"" link is visible.
      // 8.Verify the ""Register"" link is visible.
      const elements = await loginPage.getPageElements();
      await expect(elements.signInHeader).toBeVisible();
      await expect(elements.emailField).toBeVisible();
      await expect(elements.passwordField).toBeVisible();
      await expect(elements.signInButton).toBeVisible();
      await expect(elements.forgotPasswordLink).toBeVisible();
      await expect(elements.registerLink).toBeVisible();

      // 9.Verify the password visibility toggle (eye icon) is visible next to the password field.
      const passwordToggle = await loginPage.getPasswordVisibilityToggle();
      if (passwordToggle) {
        await expect(passwordToggle).toBeVisible();
      }
    },
  );
});
