import { test } from "../../utils";
import {
  setupPayeeWorkflow,
  vendorBasicInformation,
  paymentDetails,
  validateAddNewVendorIndividualEmployeeFlow,
} from "../spec_utils/payeeUtils";

test.describe("Payee Onboarding > Union - New Vendor : Individual type Payee", () => {
  test(
    "Payee Onboarding > Union - New Vendor : Individual type Payee",
    { tag: ["@CASE_T4C5", "@PLAN_TP-04", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const { payeePage } = await setupPayeeWorkflow(page);
      await payeePage.navigateToPayees();
      await payeePage.selectVendor();
      await vendorBasicInformation(payeePage);
      await payeePage.selectTaxClassification();
      await payeePage.fillTaxDetails();
      await payeePage.navigateToNextStep();
      await paymentDetails(payeePage);
      await payeePage.uploadAgentDocuments();
      await page.waitForTimeout(7000);
      await payeePage.finish();
      validateAddNewVendorIndividualEmployeeFlow({});
    },
  );
});
