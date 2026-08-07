import { test, expect, LoginPage } from "../../utils";
import {
  verify_configureSignatures,
  companyDetailsSubmission,
} from "../spec_utils/dashboardUtils";

test.describe("Signature Configuration", () => {
  test(
    "Signature Configuration",
    { tag: ["@CASE_T3C4", "@PLAN_TP-03", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      const navigationSupport = await loginPage.login("admin");
      const dashboardPage =
        await navigationSupport.navigateToDashboardPage(page);
      await companyDetailsSubmission(dashboardPage);
      await dashboardPage.configureSignaturesStartButton();
      await dashboardPage.clickCheckNumberInput();
      // 3. Ensure the default option is the Single option
      await dashboardPage.signatureDefaultOption();
      // 3. Ensure the user can upload both single type and double type signature
      await dashboardPage.signaturePolicyOption();
      await dashboardPage.uploadSignature();
      // 4. Ensure the Signature is visible
      await dashboardPage.signatureVisible();
      await dashboardPage.clickSaveButton();
      // 5. Ensure the Signature details are saved and the button state changes to 'View Form' and the 'Completed' state displays on the Configure Signature section.
      expect(
        await dashboardPage.verifyConfigureSignaturesStatus(),
      ).toBeTruthy();
      await verify_configureSignatures({});
    },
  );
});
