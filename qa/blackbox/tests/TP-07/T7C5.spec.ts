import { ReportsPage } from "../../pages/reportspage";
import { test, expect, LoginPage } from "../../utils";
import { selectCompany } from "../spec_utils/dashboardUtils";

const TEST_DATA = {
  COMPANY: "Broadway Union Productions",
  REPORTS_TEXT: "Reports",
  EXPORT_OPTIONS: {
    PDF: "Export as PDF",
    CSV: "Export as CSV",
  },
};

test.describe("Reports > Company Summary > Export Functionality", () => {
  test(
    "Reports > Company Summary > Export Functionality",
    { tag: ["@CASE_T7C5", "@PLAN_TP-07", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      const navigationSupport = await loginPage.login("admin");
      const dashboardPage =
        await navigationSupport.navigateToDashboardPage(page);
      await selectCompany(dashboardPage, TEST_DATA.COMPANY);
      const reportsLink = page.getByRole("link", {
        name: TEST_DATA.REPORTS_TEXT,
      });
      await expect(reportsLink).toBeEnabled();
      await reportsLink.click();

      const reportsPage = new ReportsPage(page);
      await expect(reportsPage.reportstext()).toHaveText(
        TEST_DATA.REPORTS_TEXT,
      );
      await reportsPage.exportbuttontext().click();
      // 4.Verify that clicking the Export dropdown displays the options: Export as PDF and Export as CSV.
      await expect(reportsPage.exportAsPDFOption()).toHaveText(
        TEST_DATA.EXPORT_OPTIONS.PDF,
      );
      await expect(reportsPage.exportAsCSVOption()).toHaveText(
        TEST_DATA.EXPORT_OPTIONS.CSV,
      );
      const validateDownload = async (
        exportMethod: () => Promise<any>,
        extension: string,
        label: string,
      ) => {
        const download = await exportMethod();
        const fileName = download.suggestedFilename();
        console.log(`${label} File Name:`, fileName);
        const isCorrect = await reportsPage.checkDownloadFormat(
          download,
          extension,
        );
        expect(isCorrect).toBe(true);
      };
      // 6.Ensure the file name should be in the following format "company-summary-DD MON YYYY-to-DD MON YYYY.pdf"
      await validateDownload(() => reportsPage.exportAsPDF(), ".pdf", "PDF");
      await reportsPage.exportbuttontext().click();
      // 7. Ensure the file name should be downloaded in the CSV format with in the following file name format "company-summary-DD MON YYYY-to-DD MON YYYY.csv"
      await validateDownload(() => reportsPage.exportAsCSV(), ".csv", "CSV");
    },
  );
});
