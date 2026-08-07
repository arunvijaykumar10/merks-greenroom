import { Page, Locator } from "@playwright/test";

export class ReportsPage {
  private page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  reportstext(): Locator {
    return this.page.locator("text=Reports");
  }

  companySummarytext(): Locator {
    return this.page.getByRole("tab", { name: "Company Summary" });
  }

  payeereportstext(): Locator {
    return this.page.getByRole("tab", { name: "Payee Reports" });
  }

  unionreportstext(): Locator {
    return this.page.getByRole("tab", { name: "Union Reports" });
  }

  productionNametext() {
    return this.page.getByText("Production Name");
  }

  productionTypetext() {
    return this.page.getByText("Production Type");
  }

  eintext() {
    return this.page.getByText("EIN");
  }

  reportPeriodtext() {
    return this.page.getByText("Report Period");
  }

  summaryOverviewtext() {
    return this.page.getByRole("heading", { name: "Summary Overview" });
  }

  totalPayeestext() {
    return this.page.getByText("Total Payees");
  }

  totalGrossWagestext() {
    return this.page.getByText("Total Gross Wages");
  }

  totalNetPaytext() {
    return this.page.getByText("Total Net Pay");
  }

  totalEmployerCoststext() {
    return this.page.getByText("Total Employer Costs");
  }

  exportbuttontext() {
    return this.page.getByRole("button", { name: "Export" });
  }

  async checkDateFormat(): Promise<boolean> {
    const dateButton = this.page
      .locator("button")
      .filter({ hasText: /\d{1,2} \w{3} \d{4} - \d{1,2} \w{3} \d{4}/ });
    const isVisible = await dateButton.isVisible();
    return isVisible;
  }

  async getDateRangeText(): Promise<string> {
    const dateButton = this.page
      .locator("button")
      .filter({ hasText: /\d{1,2} \w{3} \d{4} - \d{1,2} \w{3} \d{4}/ });
    return (await dateButton.textContent()) || "";
  }

  searchboxPayeeText() {
    return this.page.getByRole("textbox", { name: "Search payee reports..." });
  }

  noPayeeReportstext() {
    return this.page.getByText("No payee reports found");
  }

  searchboxUnionText() {
    return this.page.getByRole("textbox", { name: "Search union reports..." });
  }

  noUnionReportstext() {
    return this.page.getByText("No union reports found");
  }

  payeesFoundText() {
    return this.page.getByText("0 payees found");
  }

  unionReportsText() {
    return this.page.getByText("0 union reports");
  }

  noPayrollRunsText() {
    return this.page.getByText(
      "No payroll runs found with paid or partially paid status for the specified date range",
    );
  }

  async getProductionNameValue(): Promise<string> {
    const productionNameElement = this.page
      .locator("text=Production Name")
      .locator("..")
      .locator("h6.MuiTypography-subtitle1");
    return (await productionNameElement.textContent()) || "";
  }

  async getProductionTypeValue(): Promise<string> {
    const productionTypeElement = this.page
      .locator("text=Production Type")
      .locator("..")
      .locator("h6.MuiTypography-subtitle1");
    return (await productionTypeElement.textContent()) || "";
  }

  async getEINValue(): Promise<string> {
    const einElement = this.page
      .locator("text=EIN")
      .locator("..")
      .locator("h6.MuiTypography-subtitle1");
    return (await einElement.textContent()) || "";
  }

  async getReportPeriodValue(): Promise<string> {
    const reportPeriodElement = this.page
      .locator("text=Report Period")
      .locator("..")
      .locator("h6.MuiTypography-subtitle1");
    return (await reportPeriodElement.textContent()) || "";
  }

  async checkDownloadFormat(
    download: any,
    expectedExtension: string,
  ): Promise<boolean> {
    const fileName = download.suggestedFilename();
    const basePattern =
      /^company-summary-\d{1,2} \w{3} \d{4}-to-\d{1,2} \w{3} \d{4}/;
    return basePattern.test(fileName) && fileName.endsWith(expectedExtension);
  }

  exportAsPDFOption() {
    return this.page.getByRole("menuitem", { name: "Export as PDF" });
  }

  exportAsCSVOption() {
    return this.page.getByRole("menuitem", { name: "Export as CSV" });
  }

  async exportAsPDF() {
    const download1Promise = this.page.waitForEvent("download");
    await this.page.getByRole("menuitem", { name: "Export as PDF" }).click();
    const download1 = await download1Promise;
    return download1;
  }

  async exportAsCSV() {
    const download2Promise = this.page.waitForEvent("download");
    await this.page.getByRole("menuitem", { name: "Export as CSV" }).click();
    const download2 = await download2Promise;
    return download2;
  }
}

export default ReportsPage;
