import { test, expect, RegistrationPage } from "../../utils";

test.describe("Registration Page Workflow", () => {
  test(
    "Registration page basic view",
    { tag: ["@CASE_T1C4", "@PLAN_TP-01", "@PRIORITY_MINOR"] },
    async ({ page }) => {
      const registrationPage = new RegistrationPage(page);

      // 1.Registration page loads successfully.
      await registrationPage.navigateToRegistration();

      // 2."Registration" header is displayed.
      // 3."Company Information" sub-header is displayed.
      // 4.All Company Information fields are visible and editable.
      // 7."User Information" sub-header is displayed.
      // 8.All User Information fields are visible and editable.
      // 9.Terms and Conditions checkbox is visible and selectable.
      // 10.Privacy Policy checkbox and download icon are visible and clickable.
      // 11.Register button is visible and enabled.
      // 12.Return to sign in link is visible and clickable.
      const elements = await registrationPage.getPageElements();
      await expect(elements.registrationHeader).toBeVisible();
      await expect(elements.companyInfoSection).toBeVisible();
      await expect(elements.userInfoSection).toBeVisible();
      await expect(elements.entityNameField).toBeVisible();
      await expect(elements.firstNameField).toBeVisible();
      await expect(elements.lastNameField).toBeVisible();
      await expect(elements.emailField).toBeVisible();
      await expect(elements.passwordField).toBeVisible();
      await expect(elements.confirmPasswordField).toBeVisible();
      await expect(elements.termsCheckbox).toBeVisible();
      await expect(elements.privacyCheckbox).toBeVisible();
      await expect(elements.registerButton).toBeVisible();
      await expect(elements.returnToSignInLink).toBeVisible();

      // 5.Entity Type dropdown contains the following options:
      //  - Limited Liability Company
      //  - Limited Partnership
      //  - Corporation
      //  - Single-member LLC/Sole Proprietor
      //  - Non-Profit
      await registrationPage.clickEntityTypeDropdown();
      const expectedEntityOptions = [
        "Limited Liability Company",
        "Limited Partnership",
        "Corporation",
        "Single-member LLC/Sole Proprietor",
        "Non-Profit",
      ];
      const actualEntityOptions = await registrationPage.getEntityTypeOptions();
      for (const option of expectedEntityOptions) {
        await expect(
          page.getByRole("option", { name: option, exact: true }),
        ).toBeVisible();
      }
      expect(actualEntityOptions).toHaveLength(expectedEntityOptions.length);
      expect(actualEntityOptions.sort()).toEqual(expectedEntityOptions.sort());

      // 6.Role/Title dropdown contains the following options:
      //  - Accountant
      //  - Assistant/Associate Company Manager
      //  - Assistant/Associate General Manager
      //  - Bookkeeper
      //  - Company Manager
      //  - Custom or Other Authorized Member
      //  - General Manager
      //  - Producer
      await registrationPage.clickRoleTitleDropdown();
      const expectedRoleOptions = [
        "Accountant",
        "Assistant/Associate Company Manager",
        "Assistant/Associate General Manager",
        "Bookkeeper",
        "Company Manager",
        "Custom or Other Authorized Member",
        "General Manager",
        "Producer",
      ];
      const actualRoleOptions = await registrationPage.getRoleTitleOptions();
      for (const role of expectedRoleOptions) {
        await expect(
          page.getByRole("option", { name: role, exact: true }),
        ).toBeVisible();
      }
      expect(actualRoleOptions).toHaveLength(expectedRoleOptions.length);
      expect(actualRoleOptions.sort()).toEqual(expectedRoleOptions.sort());

      await registrationPage.clickReturnToSignIn();
      const currentUrl = await registrationPage.getCurrentUrl();
      expect(currentUrl).toBe(process.env.LOGIN_URL);
    },
  );
});
