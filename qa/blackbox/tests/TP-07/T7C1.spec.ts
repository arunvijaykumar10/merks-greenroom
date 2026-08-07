import { test, expect, LoginPage } from "../../utils";
import { selectCompany } from "../spec_utils/dashboardUtils";
import { ReportsPage } from "../../pages/reportspage";

test.describe("Verify Reports Screen basic view", () => {
  test(
    "Verify Reports Screen basic view",
    { tag: ["@CASE_T7C1", "@PLAN_TP-07", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      const navigationSupport = await loginPage.login("admin");
      const dashboardPage =
        await navigationSupport.navigateToDashboardPage(page);
      await selectCompany(dashboardPage, "Broadway Union Productions");
      // 3. Ensure once a first payee is onboarded then the ‘Reports’ tab should be enabled.
      await expect(page.getByRole("link", { name: "Reports" })).toBeEnabled();
      await page.getByRole("link", { name: "Reports" }).click();
      const reportsPage = new ReportsPage(page);
      await expect(reportsPage.reportstext()).toHaveText("Reports");
      //4. Ensure that the following tabs displays under the Reports header : Company Summary, Payee Reports and Union Reports.
      await expect(reportsPage.companySummarytext()).toHaveText(
        "Company Summary",
      );
      await expect(reportsPage.payeereportstext()).toHaveText("Payee Reports");
      await expect(reportsPage.unionreportstext()).toHaveText("Union Reports");
      //4. Ensure the Date calendar displays under the Company Summary tab.
      expect(await reportsPage.checkDateFormat()).toBe(true);
      console.log("Date Range:", await reportsPage.getDateRangeText());
      //4. Ensure the Export button displays
      await expect(reportsPage.exportbuttontext()).toBeVisible();
      //4. Ensure the following data displays with the label name under its data : Production Name : Company name , EIN : XX-XXXXXXX, Production Type :  Companies, Report Period : DD Mon. YYYY - DD Mon. YYYY
      await expect(reportsPage.productionNametext()).toHaveText(
        "Production Name",
      );
      const productionName = await reportsPage.getProductionNameValue();
      console.log("Production Name Value:", productionName);
      expect(productionName).toContain("Broadway Union Productions");
      await expect(reportsPage.productionTypetext()).toHaveText(
        "Production Type",
      );
      const productionType = [
        "Limited Liability Company",
        "Limited Partnership",
        "Corporation",
        "Single-member LLC/Sole Proprietor",
        "Non-Profit",
        "Production",
      ];
      const productionTypeValue = await reportsPage.getProductionTypeValue();
      console.log("Production Type Value:", productionTypeValue);
      expect(productionType).toContain(productionTypeValue);
      await expect(reportsPage.eintext()).toHaveText("EIN");
      const einValue = await reportsPage.getEINValue();
      console.log("EIN Value:", einValue);
      expect(einValue).toMatch(/^\d{2}-\d{7}$/);
      await expect(reportsPage.reportPeriodtext()).toHaveText("Report Period");
      const reportPeriodValue = await reportsPage.getReportPeriodValue();
      console.log("Report Period Value:", reportPeriodValue);
      expect(reportPeriodValue).toMatch(
        /^\d{1,2} \w{3} \d{4} - \d{1,2} \w{3} \d{4}$/,
      );
      await expect(reportsPage.summaryOverviewtext()).toHaveText(
        "Summary Overview",
      );
      //4. Summary Overview section displays under the Company details with the following information : Total Payees, Total Gross Wages, Total Net Pay, Total Employer Costs
      await expect(reportsPage.totalPayeestext()).toHaveText("Total Payees");
      await expect(reportsPage.totalGrossWagestext()).toHaveText(
        "Total Gross Wages",
      );
      await expect(reportsPage.totalNetPaytext()).toHaveText("Total Net Pay");
      await expect(reportsPage.totalEmployerCoststext()).toHaveText(
        "Total Employer Costs",
      );
      //4. Ensure the Company Summary table “No payroll runs found with paid or partially paid status for the specified date range”
      // await expect(reportsPage.noPayrollRunsText()).toHaveText('No payroll runs found with paid or partially paid status for the specified date range');
      await reportsPage.payeereportstext().click();
      // 5. Ensure ‘Search’ button displays with the following placeholder text ‘Search payee reports…’ and date calendar displays
      await expect(reportsPage.searchboxPayeeText()).toHaveAttribute(
        "placeholder",
        "Search payee reports...",
      );
      expect(await reportsPage.checkDateFormat()).toBe(true);
      // 5. Ensure ‘0 Payees found’ text displays.
      await expect(reportsPage.payeesFoundText()).toHaveText("0 payees found");
      // 5. Ensure the Payee Reports table displays “No payroll runs found with paid or partially paid status for the specified date range”
      // await expect(reportsPage.noPayrollRunsText()).toHaveText('No payroll runs found with paid or partially paid status for the specified date range');
      await reportsPage.unionreportstext().click();
      // 6. Ensure ‘Search’ button displays with the following placeholder text ‘Search union reports…’ and date calendar displays
      await expect(reportsPage.searchboxUnionText()).toHaveAttribute(
        "placeholder",
        "Search union reports...",
      );
      expect(await reportsPage.checkDateFormat()).toBe(true);
      // 6. Ensure ‘0 Union reports’ text displays.
      await expect(reportsPage.unionReportsText()).toHaveText(
        "0 union reports",
      );
      // 6. Ensure the Union Reports table displays “No payroll runs found with paid or partially paid status for the specified date range”
      // await expect(reportsPage.noPayrollRunsText()).toHaveText('No payroll runs found with paid or partially paid status for the specified date range');
    },
  );
});
