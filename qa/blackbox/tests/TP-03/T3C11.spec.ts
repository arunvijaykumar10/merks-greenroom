import { test } from "../../utils";
import { setupCompanyWorkflow } from "../../tests/spec_utils/dashboardUtils";

test.describe("Company Onboarding Full Flow Workflow", () => {
  test(
    "Company Onboarding Full Flow Workflow",
    { tag: ["@CASE_T3C11", "@PLAN_TP-03", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      await setupCompanyWorkflow(page);
    },
  );
});
