import { test } from "../../utils";
import {
  setupPayeeWorkflow,
  contractorBasicInformation,
  paymentDetails,
  validateContractorIndividualNewEmployeeFlow,
} from "../spec_utils/payeeUtils";

test.describe("Payee Onboarding > Union - New Contractor : Individual type Payee", () => {
  test(
    "Payee Onboarding > Union - New Contractor : Individual type Payee",
    { tag: ["@CASE_T4C9", "@PLAN_TP-04", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const { payeePage } = await setupPayeeWorkflow(page);
      await payeePage.navigateToPayees();
      await payeePage.selectContractor();
      await contractorBasicInformation(payeePage);
      await payeePage.selectTaxClassification();
      await payeePage.fillTaxDetails();
      await payeePage.navigateToNextStep();
      await paymentDetails(payeePage);
      await payeePage.uploadAgentDocuments();
      await page.waitForTimeout(7000);
      await payeePage.finish();
      validateContractorIndividualNewEmployeeFlow({});
    },
  );
});
