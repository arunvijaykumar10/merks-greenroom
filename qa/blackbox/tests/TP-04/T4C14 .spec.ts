import { test } from "../../utils";
import {
  setupPayeeWorkflow,
  nonUnionWorkCompensation,
  paymentDetails,
  loanoutBasicDetails,
  validateAddNewNonUnionLoanoutEmployeeWorkflow,
} from "../spec_utils/payeeUtils";

test.describe("Payee Onboarding > Non-Union - New Loanout Payee", () => {
  test(
    "Payee Onboarding > Non-Union - New Loanout Payee",
    { tag: ["@CASE_T4C14", "@PLAN_TP-04", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const { payeePage } = await setupPayeeWorkflow(page);
      await payeePage.navigateToPayees();
      await payeePage.selectLoanOut();
      await loanoutBasicDetails(payeePage);
      await nonUnionWorkCompensation(payeePage);
      await payeePage.selectTaxClassification();
      await payeePage.fillTaxDetails();
      await payeePage.navigateToNextStep();
      await paymentDetails(payeePage);
      await payeePage.uploadAgentDocuments();
      await page.waitForTimeout(7000);
      await payeePage.finish();
      validateAddNewNonUnionLoanoutEmployeeWorkflow({});
    },
  );
});
