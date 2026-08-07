import { test, expect } from "../../utils";
import {
  setupPayeeWorkflow,
} from "../spec_utils/payeeUtils";

test.describe("Add Payee table - Filter functionality", () => {
  test(
    "Add Payee table - Filter functionality",
    { tag: ["@CASE_T4C18", "@PLAN_TP-04", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const { payeePage } = await setupPayeeWorkflow(page);
      await payeePage.payeesLink.click();
      const expectedHeaders = ['Name', 'Union Status', 'Job Title', 'Department', 'Onboard Status', 'Start Date', 'Paid To Date'];
      expect(await payeePage.verifyTableHeaders()).toEqual(expectedHeaders);
      await payeePage.setRowsPerPage('50');
      await payeePage.clickFilterButton();
      await payeePage.selectFilterColumn('Name');
      await payeePage.selectRandomFilterValue();
      const filterText = await payeePage.getFilterText();
      const nameText = await payeePage.nameText();
      const cleanFilterText = filterText.replace(/^Name:\s*/, '').replace(/^Name\s*/, '');
      expect(cleanFilterText === nameText || filterText.includes(nameText) || nameText.includes(cleanFilterText)).toBe(true);
      await payeePage.clickClearAll();
      const tabs = ['Employee', 'Loan out', 'Vendors', 'Contractors'];
      const clickMethods = [payeePage.clickEmployeeTab, payeePage.clickLoanOutTab, payeePage.clickVendorsTab, payeePage.clickContractorsTab];
      for (let i = 0; i < tabs.length; i++) {
        await clickMethods[i].call(payeePage);
        const tabCount = await payeePage.getTabCount(tabs[i]);
        const tableCount = await payeePage.getTableRowCount();
        console.log(`${tabs[i]} - Tab: ${tabCount}, Table: ${tableCount}`);
      }
    },
  );
});
