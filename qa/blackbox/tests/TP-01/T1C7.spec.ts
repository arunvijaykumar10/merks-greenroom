import { test, expect, LoginPage, ConfigureSignaturePage } from "../../utils";

test.describe("Configure Signatures Form Workflow", () => {
  test(
    "Configure signatures form basic view",
    { tag: ["@CASE_T1C7", "@PLAN_TP-01", "@PRIORITY_MINOR"] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      const configureSignaturePage = new ConfigureSignaturePage(page);

      await loginPage.login();
      await configureSignaturePage.selectCompany();
      await configureSignaturePage.navigateToForm();

      const elements = await configureSignaturePage.getFormElements();

      // 1. Configure Signatures form loads successfully
      await expect(elements.header).toBeVisible();

      // 2. Page title displays "Configure Signatures"
      await expect(elements.header).toHaveText("Configure Signatures");

      // 3. Subheader text displays the signature upload message
      const subheaderText =
        "Upload an image of your signature(s), or verify the first and last name of an authorized company signatory for checks that are printed and mailed by Greenroom.";
      await expect(page.locator("text=" + subheaderText).first()).toBeVisible();

      // 4. When Single is selected: Only Upload Signature button and Save button are visible, Double option is available but not selected
      await expect(elements.singleRadio).toBeChecked();
      await expect(elements.doubleRadio).not.toBeChecked();
      await expect(elements.uploadButton).toBeVisible();
      await expect(elements.saveButton).toBeVisible();

      // 5. When Double is selected: Primary and Secondary signature sections appear with all required elements
      await configureSignaturePage.selectDoubleOption();
      await expect(elements.doubleRadio).toBeChecked();

      // Primary Signature section appears with Upload Primary Signature button
      await expect(page.locator('text="Primary Signature"')).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Upload Primary Signature" }),
      ).toBeVisible();

      // Secondary Signature section appears with Upload Secondary Signature button
      await expect(page.locator('text="Secondary Signature"')).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Upload Secondary Signature" }),
      ).toBeVisible();

      // Secondary Signature includes radio buttons for Upload and Draw
      await expect(page.getByRole("radio", { name: "Upload" })).toBeVisible();
      await expect(page.getByRole("radio", { name: "Draw" })).toBeVisible();

      // Save button remains visible at the bottom
      await expect(elements.saveButton).toBeVisible();
    },
  );
});
