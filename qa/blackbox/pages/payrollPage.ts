import { Page, Locator } from "@playwright/test";

export class PayrollPage {
  private page: Page;
  readonly runPayrollLink: Locator;
  readonly runNewPayrollButton: Locator;
  readonly confirmButton: Locator;
  readonly nextButton: Locator;
  readonly expandAllButton: Locator;
  readonly employeesLoanoutsStepper: Locator;
  readonly employeesLoanoutsHeader: Locator;
  readonly employeesVendorStepper: Locator;
  readonly payrollTypeLabel: Locator;
  readonly payFrequencyLabel: Locator;
  readonly payPeriodLabel: Locator;
  readonly checkDateLabel: Locator;
  readonly addWorkerButton: Locator;
  readonly employeesPayeesLabel: Locator;
  readonly nameHeader: Locator;
  readonly rateHeader: Locator;
  readonly hoursWorkedHeader: Locator;
  readonly incrementsHeader: Locator;
  readonly totalGrossWagesHeader: Locator;
  readonly deductionsHeader: Locator;
  readonly allowancesHeader: Locator;
  readonly reimbursementsHeader: Locator;
  readonly totalReimbAllowancesHeader: Locator;
  readonly employeeCheckbox: Locator;
  readonly employeeNameCell: Locator;
  readonly employeeTypeText: Locator;
  readonly employeeUnionName: Locator;
  readonly employeeRateAmount: Locator;
  readonly employeeRatePerPeriod: Locator;
  readonly hoursWorkedInput: Locator;
  readonly hoursWorkedValue: Locator;
  readonly addIncrementButton: Locator;
  readonly incrementTypeText: Locator;
  readonly incrementAmountText: Locator;
  readonly totalGrossWagesCell: Locator;
  readonly aea401kLabel: Locator;
  readonly aeaDuesLabel: Locator;
  readonly aeaDuesDeduction: Locator;
  readonly agentFeeLabel: Locator;
  readonly agentFeeDeduction: Locator;
  readonly managerFeeLabel: Locator;
  readonly managerFeeDeduction: Locator;
  readonly allowanceCategoryText: Locator;
  readonly allowanceAmountText: Locator;
  readonly allowanceLabel: Locator;
  readonly addReimbursementButton: Locator;
  readonly totalReimbAllowancesCell: Locator;
  readonly payrollPeriodDisplay: Locator;
  readonly confirmPayrollCreationTitle: Locator;
  readonly confirmPayrollCreationDescription: Locator;
  readonly confirmDialogPeriod: Locator;
  readonly cancelButton: Locator;
  readonly regularPayrollHeading: Locator;
  readonly payContractorsVendorsStepper: Locator;
  readonly vendorsContractorsListHeader: Locator;
  readonly invitePayeeButton: Locator;
  readonly allPayeesLabel: Locator;
  readonly contractorCheckbox: Locator;
  readonly totalPayHeader: Locator;
  readonly contractorReimbursementsHeader: Locator;
  readonly agentTypeLabel: Locator;
  readonly noReimbursementText: Locator;
  readonly agentRowExpandButton: Locator;
  readonly agentTotalPayAmount: Locator;
  readonly managerTypeLabel: Locator;
  readonly managerRowExpandButton: Locator;
  readonly managerTotalPayAmount: Locator;
  readonly payrollSummaryStepper: Locator;
  readonly payrollDetailsStepper: Locator;
  readonly unionReportsStepper: Locator;
  readonly reviewPayrollStepper: Locator;
  readonly wagesHeader: Locator;
  readonly deductionAdditionHeader: Locator;
  readonly taxesHeader: Locator;
  readonly netPayHeader: Locator;
  readonly employerFringeHeader: Locator;
  readonly wagesTypeSubHeader: Locator;
  readonly wagesRateSubHeader: Locator;
  readonly wagesUnitSubHeader: Locator;
  readonly wagesAmountSubHeader: Locator;
  readonly wagesCodeSubHeader: Locator;
  readonly deductionTypeSubHeader: Locator;
  readonly deductionAmountSubHeader: Locator;
  readonly deductionCodeSubHeader: Locator;
  readonly taxesTypeSubHeader: Locator;
  readonly taxesAmountSubHeader: Locator;
  readonly netPayAmountSubHeader: Locator;
  readonly employerFringeTypeSubHeader: Locator;
  readonly employerFringeAmountSubHeader: Locator;
  readonly socialSecurityTaxLabel: Locator;
  readonly medicareLabel: Locator;
  readonly additionalMedicareLabel: Locator;
  readonly nyPaidFamilyLeaveLabel: Locator;
  readonly federalIncomeTaxLabel: Locator;
  readonly nyStateTaxLabel: Locator;
  readonly nySdiLabel: Locator;
  readonly summaryHeader: Locator;
  readonly vendorFee: Locator;
  readonly vendorGreenroomFee: Locator;
  readonly statusPendingText: Locator;
  readonly reviewSubmitButton: Locator;
  readonly employeeNameHeader: Locator;
  readonly ssnEinHeader: Locator;
  readonly salaryHeader: Locator;
  readonly adjustmentsHeader: Locator;
  readonly grossSalaryHeader: Locator;
  readonly dues25Header: Locator;
  readonly healthHeader: Locator;
  readonly pension6Header: Locator;
  readonly k401_1Header: Locator;
  readonly k401_3Header: Locator;
  readonly deferralRateHeader: Locator;
  readonly submitReportButton: Locator;
  readonly statusSubmittedText: Locator;
  readonly viewReportButton: Locator;
  readonly submitPayroll: Locator;
  readonly pipchart: Locator;
  readonly finishPayroll: Locator;

  constructor(page: Page) {
    this.page = page;
    this.runPayrollLink = page.getByRole("link", { name: "Run Payroll" });
    this.runNewPayrollButton = page.getByRole("button", {
      name: "Run New Payroll",
    });
    this.confirmButton = page.getByRole("button", { name: "Confirm" });
    this.nextButton = page
      .getByTestId("payroll-step-footer")
      .getByRole("button", { name: "Next" });
    this.expandAllButton = page.getByRole("button", { name: "Expand All" });
    this.employeesLoanoutsStepper = page.locator(".MuiStepLabel-label", {
      hasText: "Employees & Loanouts",
    });
    this.employeesVendorStepper = page.locator(".MuiStepLabel-label", {
      hasText: "Employees & Loanouts",
    });
    this.employeesLoanoutsHeader = page.getByRole("heading", {
      name: "Employees & Loanouts",
    });
    this.payrollTypeLabel = page.getByText(/Type:\s*Regular Payroll/i);
    this.payFrequencyLabel = page.getByText(/Pay Frequency:\s*Weekly/i);
    this.payPeriodLabel = page.getByText(/Pay Period:/i);
    this.checkDateLabel = page.getByText(/Check Date:/i);
    this.addWorkerButton = page.getByRole("button", { name: "Add Worker" });
    this.employeesPayeesLabel = page.getByText(/EMPLOYEES\s*\d+\s*Payees?/i);
    this.nameHeader = page.getByRole("columnheader", { name: "Name" });
    this.rateHeader = page.getByRole("columnheader", { name: "Rate" });
    this.hoursWorkedHeader = page.getByRole("columnheader", {
      name: /Hour\(s\) Worked/i,
    });
    this.incrementsHeader = page.getByRole("columnheader", {
      name: "Increments",
    });
    this.totalGrossWagesHeader = page.getByRole("columnheader", {
      name: "Total Gross Wages",
    });
    this.deductionsHeader = page.getByRole("columnheader", {
      name: "Deductions",
    });
    this.allowancesHeader = page.getByRole("columnheader", {
      name: "Allowances",
      exact: true,
    });
    this.reimbursementsHeader = page.getByRole("columnheader", {
      name: "Reimbursements",
    });
    this.totalReimbAllowancesHeader = page.getByRole("columnheader", {
      name: "Total Reimb & Allowances",
    });
    this.employeeCheckbox = page.locator('input[type="checkbox"]').first();
    this.employeeNameCell = page.locator('[data-testid="employee-name"]');
    this.employeeTypeText = page.getByText("Employee").first();
    this.employeeUnionName = page.getByText(/Actors'?\s*Equity/i);
    this.employeeRateAmount = page.locator('[data-testid="rate-amount"]');
    this.employeeRatePerPeriod = page.locator(
      '[data-testid="rate-per-period"]',
    );
    this.hoursWorkedInput = page.locator('input[name="hoursWorked"]');
    this.hoursWorkedValue = page
      .locator('input[value="40"]')
      .or(page.getByText("40").first());
    this.addIncrementButton = page.getByRole("button", {
      name: /Add Increment/i,
    });
    this.incrementTypeText = page.locator('[data-testid="increment-type"]');
    this.incrementAmountText = page.locator('[data-testid="increment-amount"]');
    this.totalGrossWagesCell = page.locator(
      '[data-testid="total-gross-wages"]',
    );
    this.aea401kLabel = page.getByText("AEA-401k");
    this.aeaDuesLabel = page.getByText("AEA-Dues");
    this.aeaDuesDeduction = page.locator('[data-testid="aea-dues-deduction"]');
    this.agentFeeLabel = page.getByText(/Agent.*Fee/i);
    this.agentFeeDeduction = page.locator(
      '[data-testid="agent-fee-deduction"]',
    );
    this.managerFeeLabel = page.getByText(/Manager.*Fee/i);
    this.managerFeeDeduction = page.locator(
      '[data-testid="manager-fee-deduction"]',
    );
    this.allowanceCategoryText = page.locator(
      '[data-testid="allowance-category"]',
    );
    this.allowanceAmountText = page.locator('[data-testid="allowance-amount"]');
    this.allowanceLabel = page.getByText(/Allowance/i);
    this.addReimbursementButton = page.getByText("Reimbursement", {
      exact: true,
    });
    this.totalReimbAllowancesCell = page.locator(
      '[data-testid="total-reimb-allowances"]',
    );
    this.payrollPeriodDisplay = page
      .getByRole("button", { name: "Run new Payroll" })
      .locator("..")
      .getByRole("combobox");
    this.confirmPayrollCreationTitle = page.getByText(
      "Confirm Payroll Creation",
    );
    this.confirmPayrollCreationDescription = page.getByText(
      "Are you sure you want to create a new payroll run?",
    );
    this.confirmDialogPeriod = page
      .locator('[role="dialog"]')
      .getByText(
        /Period:\s*\w{3}\s+\d{1,2},\s+\d{4}\s*-\s*\w{3}\s+\d{1,2},\s+\d{4}/,
      );
    this.cancelButton = page.getByRole("button", { name: "Cancel" });
    this.regularPayrollHeading = page.getByText(/Type:\s*Regular Payroll/i);
    this.payContractorsVendorsStepper = page.locator(".MuiStepLabel-label", {
      hasText: "Vendors & Contractors",
    });
    this.vendorsContractorsListHeader = page
      .getByText("Vendors & Contractors", { exact: false })
      .first();
    this.invitePayeeButton = page.getByRole("button", {
      name: /Invite Payee/i,
    });
    this.allPayeesLabel = page.getByText(/All Third Parties\s*\(\d+\)/i);
    this.contractorCheckbox = page.locator('input[type="checkbox"]').first();
    this.totalPayHeader = page.getByRole("columnheader", { name: "Total Pay" });
    this.contractorReimbursementsHeader = page.getByRole("columnheader", {
      name: "Reimbursements",
    });
    this.agentTypeLabel = page.getByText("Agent", { exact: true });
    this.noReimbursementText = page.getByText("-", { exact: true }).first();
    this.agentRowExpandButton = page
      .locator("tr")
      .filter({ hasText: "Agent" })
      .locator("button")
      .first();
    this.agentTotalPayAmount = page
      .locator("tr")
      .filter({ hasText: "Agent" })
      .locator('input[type="text"]')
      .first();
    this.managerTypeLabel = page.getByText("Manager", { exact: true });
    this.managerRowExpandButton = page
      .locator("tr")
      .filter({ hasText: "Manager" })
      .locator("button")
      .first();
    this.managerTotalPayAmount = page
      .locator("tr")
      .filter({ hasText: "Manager" })
      .locator('input[type="text"]')
      .first();
    this.payrollSummaryStepper = page.locator(".MuiStepLabel-label", {
      hasText: "Payroll Summary",
    });
    this.payrollDetailsStepper = page.getByRole("tab", {
      name: "Payroll Details",
    });
    this.unionReportsStepper = page.getByRole("tab", {
      name: "Union Reports",
    });
    this.reviewPayrollStepper = page.getByRole("tab", {
      name: "Payroll Overview",
    });
    this.wagesHeader = page.getByText("Wages", { exact: true });
    this.deductionAdditionHeader = page.getByText(/Deduction\s*\/\s*Addition/i);
    this.taxesHeader = page.getByText("Taxes", { exact: true });
    this.netPayHeader = page.getByText("Net Pay", { exact: true });
    this.employerFringeHeader = page.getByText("Employer Fringe", {
      exact: true,
    });
    this.wagesTypeSubHeader = page.getByText("Type", { exact: true }).first();
    this.wagesRateSubHeader = page.getByText("Rate", { exact: true }).first();
    this.wagesUnitSubHeader = page.getByText("Unit", { exact: true }).first();
    this.wagesAmountSubHeader = page
      .getByText("Amount", { exact: true })
      .first();
    this.wagesCodeSubHeader = page.getByText("Code", { exact: true }).first();
    this.deductionTypeSubHeader = page
      .getByText("Type", { exact: true })
      .nth(1);
    this.deductionAmountSubHeader = page
      .getByText("Amount", { exact: true })
      .nth(1);
    this.deductionCodeSubHeader = page
      .getByText("Code", { exact: true })
      .nth(1);
    this.taxesTypeSubHeader = page.getByText("Type", { exact: true }).nth(2);
    this.taxesAmountSubHeader = page
      .getByText("Amount", { exact: true })
      .nth(2);
    this.netPayAmountSubHeader = page
      .getByText("Amount", { exact: true })
      .nth(3);
    this.employerFringeTypeSubHeader = page
      .getByText("Type", { exact: true })
      .nth(3);
    this.employerFringeAmountSubHeader = page
      .getByText("Amount", { exact: true })
      .nth(4);
    this.socialSecurityTaxLabel = page.getByText("Social Security Tax").first();
    this.medicareLabel = page.getByText("Medicare", { exact: true }).first();
    this.additionalMedicareLabel = page
      .getByText("Additional Medicare")
      .first();
    this.nyPaidFamilyLeaveLabel = page
      .getByText("New York Paid Family Leave Insurance")
      .first();
    this.federalIncomeTaxLabel = page.getByText("Federal Income Tax").first();
    this.nyStateTaxLabel = page.getByText("New York State Tax").first();
    this.nySdiLabel = page.getByText("New York SDI").first();
    this.summaryHeader = page.getByText("SUMMARY", { exact: true });
    this.vendorFee = page.getByText("Fee", { exact: true });
    this.vendorGreenroomFee = page
      .getByText("Greenroom fee", { exact: true })
      .last();
    this.statusPendingText = page.getByText("Pending");
    this.reviewSubmitButton = page.getByRole('button', { name: /Review.*Submit/i });
    this.employeeNameHeader = page.getByText(/Employee Name/i);
    this.ssnEinHeader = page.getByText(/SSN.*EIN/i);
    this.salaryHeader = page.getByRole("columnheader", { name: "Salary", exact: true });
    this.adjustmentsHeader = page.getByText("Adjustments");
    this.grossSalaryHeader = page.getByText("Gross Salary");
    this.dues25Header = page.getByText(/Dues\s+2\.5\s*%/i);
    this.healthHeader = page.getByRole("columnheader", { name: "Health" });
    this.pension6Header = page.getByText(/Pension\s+6\s*%/i);
    this.k401_1Header = page.getByText(/401K\s+1\s*%/i);
    this.k401_3Header = page.getByText(/401K\s+3\s*%/i);
    this.deferralRateHeader = page.getByText(/Deferral Rate/i);
    this.submitReportButton = page.getByRole('button', { name: /Submit Report/i });
    this.statusSubmittedText = page.getByText("Submitted");
    this.viewReportButton = page.getByRole('button', { name: /View Report/i });
    this.submitPayroll = this.page.getByTestId('payroll-step-header').getByRole('heading', { name: 'Submit Payroll' });
    this.pipchart = this.page.locator('foreignobject')
    this.finishPayroll = this.page.getByRole('button', { name: 'Finish Payroll' });
  }

  async clickRunPayroll(): Promise<void> {
    await this.runPayrollLink.click();
  }

  async clickRunNewPayroll(): Promise<void> {
    await this.runNewPayrollButton.click();
  }

  async clickConfirm(): Promise<void> {
    await this.confirmButton.click();
  }

  async clickNext(): Promise<void> {
    await this.nextButton.click();
  }

  async clickExpandAll(): Promise<void> {
    await this.expandAllButton.click();
  }

  getPayeeCategoryLocator(category: string, count?: number): Locator {
    if (count !== undefined) {
      return this.page
        .getByText(new RegExp(String.raw`${category}\s*\(${count}\s*Payees?\)`, "i"))
        .first();
    }
    return this.page
      .getByText(new RegExp(String.raw`${category}\s*\(\d+\s*Payees?\)`, "i"))
      .first();
  }

  getTextLocator(text: string): Locator {
    return this.page.getByText(text);
  }

  getFirstNameLocator(firstName: string): Locator {
    return this.page.getByText(firstName);
  }

  getLastNameLocator(lastName: string): Locator {
    return this.page.getByText(lastName);
  }

  getUnionLocator(union: string): Locator {
    return this.page.getByText(union);
  }

  getRateAmountLocator(amount: number): Locator {
    return this.page.getByText(`$${amount.toLocaleString()}`);
  }

  getPerPeriodLocator(perPeriod: string): Locator {
    return this.page.getByText(perPeriod);
  }

  getIncrementTypeLocator(incrementType: string): Locator {
    return this.page.getByText(incrementType);
  }

  getIncrementAmountLocator(incrementAmount: string): Locator {
    return this.page.getByText(incrementAmount);
  }

  getGrossWagesLocator(grossWages: string): Locator {
    return this.page.getByText(grossWages);
  }

  getAea401kAmountLocator(aea401k: string): Locator {
    return this.page.getByText(aea401k);
  }

  getAeaDuesAmountLocator(aeaDues: string): Locator {
    return this.page.getByText(aeaDues);
  }

  getAgentFeeAmountLocator(agentFee: string): Locator {
    return this.page.getByText(agentFee);
  }

  getManagerFeeAmountLocator(managerFee: string): Locator {
    return this.page.getByText(managerFee);
  }

  getAllowanceAmountLocator(allowanceAmount: string): Locator {
    return this.page
      .getByRole("cell")
      .filter({ hasText: /Kit.*Box.*Rental/i })
      .getByText(allowanceAmount)
      .first();
  }

  getTotalReimbAllowancesLocator(totalReimbAllowances: string): Locator {
    return this.page.getByText(totalReimbAllowances, { exact: true }).last();
  }

  async hasIncrements(incrementType: string): Promise<boolean> {
    return await this.page
      .getByText(incrementType)
      .isVisible()
      .catch(() => false);
  }

  async getPayrollPeriodText(): Promise<string> {
    return await this.payrollPeriodDisplay.inputValue();
  }

  async getConfirmDialogPeriodText(): Promise<string> {
    const text = (await this.confirmDialogPeriod.textContent()) || "";
    return text.replace(/^Period:\s*/, "");
  }

  async clickCancel(): Promise<void> {
    await this.cancelButton.click();
  }

  getAllThirdPartiesLabelLocator(count: number): Locator {
    return this.page.getByText(`All Third Parties (${count})`);
  }

  getEntityNameLocator(entityName: string): Locator {
    return this.page.getByText(entityName).first();
  }

  getAgentFeeInTotalPayLocator(agentFee: string): Locator {
    return this.page.getByText(agentFee).first();
  }

  getEmployeeNameInTotalPayLocator(employeeName: string): Locator {
    return this.page.getByText(employeeName).first();
  }

  async clickAgentRowExpand(): Promise<void> {
    await this.agentRowExpandButton.click();
  }

  async clickManagerRowExpand(): Promise<void> {
    await this.managerRowExpandButton.click();
  }

  getDepartmentLocator(unionName: string): Locator {
    return this.page.getByText(unionName).first();
  }

  getJobTitleLocator(jobTitle: string): Locator {
    return this.page.getByText(jobTitle).first();
  }

  getEmployeeFullNameLocator(fullName: string): Locator {
    return this.page.getByText(fullName).first();
  }

  getEmployeeSsnLocator(ssn: string): Locator {
    return this.page.getByText(ssn).first();
  }

  getPayeesCountLocator(unionName: string, count: number): Locator {
    return this.page.getByText(`${unionName} Total (${count} payees)`);
  }

  getWageTypeLocator(type: string): Locator {
    return this.page.getByText(type, { exact: true }).first();
  }

  getWageAmountLocator(amount: string): Locator {
    return this.page.getByText(amount).first();
  }

  getDeductionRowLocator(type: string): Locator {
    return this.page.getByText(type).first();
  }

  getDeductionAmountLocator(amount: string): Locator {
    return this.page.getByText(amount).first();
  }

  getAdditionsTotalLocator(amount: string): Locator {
    return this.page.getByText(amount).first();
  }

  getNetPayLocator(amount: string): Locator {
    return this.page.getByText(amount).first();
  }

  getEmployerFringeTypeLocator(type: string): Locator {
    return this.page.getByText(type).first();
  }

  getTotalDeductionsLocator(amount: string): Locator {
    return this.page.getByText(`(${amount})`).first();
  }

  getTotalTaxesLocator(): Locator {
    return this.page
      .locator("p.MuiTypography-root")
      .filter({ hasText: /^\(\$[\d,.]+\)$/ })
      .last();
  }

  async getTotalTaxesAmount(): Promise<number> {
    const text = await this.getTotalTaxesLocator().textContent();
    return Number.parseFloat(text!.replaceAll(/[($,)]/g, ""));
  }

  async getTaxAmountByLabel(label: string): Promise<number> {
    const row = this.page.getByText(label, { exact: true }).locator('..');
    const amountText = await row.locator(String.raw`text=/\$[\d,.]+/`).first().innerText();
    return Number.parseFloat(amountText.replaceAll(/[$,]/g, ''));
  }

  getNetPayValueLocator(): Locator {
    return this.page
      .locator("p.MuiTypography-root")
      .filter({ hasText: /^\$\d[\d,.]*$/ })
      .last();
  }

  async getNetPayValue(): Promise<number> {
    const text = await this.getNetPayValueLocator().textContent();
    return Number.parseFloat(text!.replaceAll(/[$,]/g, ""));
  }
  async finishPayrollbutton(): Promise<void> {
    await this.finishPayroll.click();
  }

}
export default PayrollPage;
