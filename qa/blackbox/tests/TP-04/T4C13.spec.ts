import { test } from "../../utils";
import {
  basicInformation,
  nonUnionWorkCompensation,
  agentRepresenatives,
  managerRepresenatives,
  taxInformation,
  paymentDetails,
  employeedocuments,
  validateAddNewNonUnionEmployeePayeeWorkflow,
  setupPayeeWorkflow,
} from "../spec_utils/payeeUtils";

test.describe("Payee Onboarding > Non-Union - New Employee with Agent and Manager", () => {
  test(
    "Payee Onboarding > Non-Union - New Employee with Agent and Manager",
    { tag: ["@CASE_T4C13", "@PLAN_TP-04", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const { payeePage } = await setupPayeeWorkflow(page);
      await payeePage.navigateToPayees();
      await basicInformation(payeePage);
      await nonUnionWorkCompensation(payeePage);
      await agentRepresenatives(payeePage);
      await managerRepresenatives(payeePage);
      await taxInformation(payeePage);
      await paymentDetails(payeePage);
      await employeedocuments(payeePage);
      validateAddNewNonUnionEmployeePayeeWorkflow({});
    },
  );
});
