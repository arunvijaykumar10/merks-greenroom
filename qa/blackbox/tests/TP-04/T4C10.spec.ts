import { test } from "../../utils";
import {
  setupPayeeWorkflow,
  paymentDetails,
  validateContractorEntityNewEmployeeFlow,
} from "../spec_utils/payeeUtils";

test.describe("Payee Onboarding > Union - New Contractor : Entity type Payee", () => {
  test(
    "Payee Onboarding > Union - New Contractor : Entity type Payee",
    { tag: ["@CASE_T4C10", "@PLAN_TP-04", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const { payeePage } = await setupPayeeWorkflow(page);
      await payeePage.navigateToPayees();
      await payeePage.selectContractor();
      await payeePage.selectEntityType();
      await payeePage.fillContractorContactDetails();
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
      validateContractorEntityNewEmployeeFlow({});
    },
  );
});
