import { Locator, Page } from "@playwright/test";
import { LoginPage } from "./common/loginPage";
import testData from "../utils/testData.json";

export class SuperAdminPage {
  readonly page: Page;
  readonly userslink: Locator;
  readonly inviteNewUserButton: Locator;
  readonly inviteUserButton: Locator;
  readonly emailInput: Locator;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly searchInput: Locator;
  readonly testCompanyCell: Locator;
  readonly payrollslink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.userslink = this.page.getByRole('link', { name: 'Users' });
    this.inviteNewUserButton = this.page.getByRole('button', { name: 'Invite New User' });
    this.inviteUserButton = this.page.getByRole('button', { name: 'Invite User' });
    this.emailInput = this.page.getByRole('textbox', { name: 'Email *' })
    this.firstNameInput = this.page.getByRole('textbox', { name: 'First Name *' })
    this.lastNameInput = this.page.getByRole('textbox', { name: 'Last Name *' })
    this.searchInput = this.page.getByRole('textbox', { name: 'Search Company by name or Company Type...' });
    this.testCompanyCell = this.page.getByRole('cell', { name: testData.companyName }).first();
    this.payrollslink = this.page.getByRole('link', { name: 'Payrolls' });
  }

  async loginAsSuperAdmin(): Promise<void> {
    const loginPage = new LoginPage(this.page);
    await loginPage.login("superadmin");
  }

  async navigateToCompaniesPage(): Promise<void> {
    await this.page.getByRole("link", { name: "Companies" }).click();
  }

  async clickCompaniesAllTab(): Promise<void> {
    await this.page.getByRole("tab", { name: "All" }).click();
    await this.page.waitForTimeout(2000);
  }

  async selectFirstAvailableCompany(): Promise<void> {
    const companyLinks = this.page.locator("tbody tr td a");
    const linkCount = await companyLinks.count();

    if (linkCount > 0) {
      await companyLinks.first().click();
    } else {
      await this.page.locator("tbody tr").first().click();
    }
    await this.page.waitForTimeout(3000);
  }

  async clickStartReviewButton(): Promise<void> {
    const startReviewButton = this.page.getByRole("button", {
      name: "Start Review",
    });
    await startReviewButton.click();
  }

  async navigateToUsersPage(): Promise<void> {
    await this.userslink.click();
  }

  async navigateToPayrollsPage(): Promise<void> {
    await this.payrollslink.click();
  }

  async inviteNewUser(): Promise<void> {
    await this.inviteNewUserButton.click();
    await this.firstNameInput.fill('Green Room');
    await this.lastNameInput.fill('Admin');
    await this.emailInput.fill('greenroomadmin@example.com');
    await this.inviteUserButton.click();
    await this.page.waitForTimeout(3000);
  }

  async isCompanyVisible(): Promise<boolean> {
    const companyElements = this.page.getByRole('cell', { name: testData.companyName });
    const count = await companyElements.count();
    return count > 0;
  }

  async clickCompanyName(): Promise<void> {
    const companyName = this.page.getByText(testData.companyName).first();
    await companyName.hover();
    await companyName.click();
  }

  approvePayrollDialog(): Locator {
    return this.page.getByRole("dialog");
  }

  async clickApprovePayrollButton(): Promise<void> {
    await this.page
      .getByRole("button", { name: /approve payroll/i })
      .click();
  }

  approvePayrollConfirmButton(): Locator {
    return this.page.getByRole("button", { name: /approve payroll/i });
  }

  cancelApprovePayrollButton(): Locator {
    return this.page.getByRole("button", { name: /cancel/i });
  }

  async confirmApprovePayroll(): Promise<void> {
    await this.approvePayrollConfirmButton().click();
    await this.page.waitForLoadState("networkidle").catch(() => { });
  }

  payrollRunHeader(): Locator {
    return this.page.getByText(/payroll run #\d+/i);
  }

  approvedPayrollInfo(): Locator {
    return this.page.getByText(/weekly.*approved/i);
  }

  tableHeader(name: string): Locator {
    return this.page.getByRole("columnheader", { name });
  }

  firstPayeeRow(): Locator {
    return this.page.getByRole("row").nth(1);
  }
}
export default SuperAdminPage;
