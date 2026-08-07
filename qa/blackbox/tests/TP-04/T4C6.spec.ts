import { test } from "../../utils";
import {
  setupPayeeWorkflow,
  paymentDetails,
  validateVendorEntityNewEmployeeFlow,
} from "../spec_utils/payeeUtils";

test.describe("Payee Onboarding > Union - New Vendor : Entity type Payee", () => {
  test(
    "Payee Onboarding > Union - New Vendor : Entity type Payee",
    { tag: ["@CASE_T4C6", "@PLAN_TP-04", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const { payeePage } = await setupPayeeWorkflow(page);
      await payeePage.navigateToPayees();
      await payeePage.selectVendor();
      await payeePage.selectEntityType();
      await payeePage.fillVendorContactDetails();
      await payeePage.fillContractorAddress();
      await payeePage.fillPersonalInfo();
      await payeePage.selectContractorWorkLocation();
      await payeePage.selectEmploymentStartDate();
      await payeePage.navigateToNextStep();
      await payeePage.selectTaxClassification();
      await payeePage.fillTaxDetails();
      await payeePage.navigateToNextStep();
      await paymentDetails(payeePage);
      await payeePage.uploadAgentDocuments();
      await page.waitForTimeout(7000);
      await payeePage.finish();
      validateVendorEntityNewEmployeeFlow({});
    },
  );
});
