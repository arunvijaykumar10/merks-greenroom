import {
  test,
  expect,
  LoginPage,
  DashboardPage,
  verifySaveButton,
} from "../../utils";

test.describe("Set Up Unions Form Workflow", () => {
  test(
    "Set up unions form basic view",
    { tag: ["@CASE_T1C8", "@PLAN_TP-01", "@PRIORITY_MINOR"] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      const dashboardPage = new DashboardPage(page);

      await loginPage.login();
      await dashboardPage.selectCompany();
      await dashboardPage.setUpUnionsStartButton();

      // 1. The "Set Up Unions" page loads successfully
      await expect(page.locator('text="Set Up Unions"').first()).toBeVisible();

      // 2. The title "Set Up Unions" and description are displayed
      await expect(page.locator('text="Set Up Unions"').first()).toBeVisible();
      await expect(
        page
          .locator(
            'text="Onboard the theatrical unions that affiliate with your production."',
          )
          .first(),
      ).toBeVisible();

      // 3. "Non-Union" and "Union" radio buttons are visible
      await expect(
        page.getByRole("radio", { name: "Non-Union" }),
      ).toBeVisible();
      await expect(
        page.getByRole("radio", { name: "Union", exact: true }),
      ).toBeVisible();

      // 4. When "Union" is selected, additional fields become visible below
      await dashboardPage.checkUnionRadioLocator();
      await expect(
        page.getByRole("radio", { name: "Union", exact: true }),
      ).toBeChecked();

      // 5. Select union option to make other fields visible
      await dashboardPage.clickUnionCombobox();

      // 6. Union and Agreement Type fields are displayed
      await expect(page.getByRole("combobox", { name: "Union" })).toBeVisible();
      await expect(
        page.getByRole("combobox", { name: "Agreement Type" }),
      ).toBeVisible();

      // 7. Select agreement type to make remaining fields visible
      await dashboardPage.clickAgreementTypeCombobox();

      // 8. All remaining form fields are displayed
      await expect(
        page.getByRole("combobox", { name: "Musical or Dramatic" }),
      ).toBeVisible();
      await expect(
        page.getByRole("textbox", { name: "AEA Employer ID" }),
      ).toBeVisible();
      await expect(
        page.getByRole("textbox", { name: "AEA Production Title" }),
      ).toBeVisible();
      await expect(
        page.getByRole("textbox", { name: "AEA Business Rep" }),
      ).toBeVisible();

      // 9. The "Save" button is visible and enabled after selections
      await verifySaveButton(page, true);
    },
  );
});
