import { Page, Locator } from "@playwright/test";
import {
  DataGenerator,
  EmployeeData,
  AgentData,
  LoanOutData,
  ContractorData,
  VendorData,
} from "../tests/spec_utils/dataGenerator";
import { BankUtils } from "./page_utils/bankConfigeUtils";

export class PayeePage {
  private dataGenerator: DataGenerator;
  private bankUtils: BankUtils;
  private employeeData: EmployeeData;
  private agentData: AgentData;
  private managerData: AgentData;
  private loanOutData: LoanOutData;
  private contractorData: ContractorData;
  private vendorData: VendorData;

  readonly emailInput: Locator;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly dobMonthCombobox: Locator;
  readonly dobDayCombobox: Locator;
  readonly dobYearCombobox: Locator;
  readonly genderCombobox: Locator;
  readonly maleOption: Locator;
  readonly phoneInput: Locator;
  readonly ssnInput: Locator;
  readonly addressInput: Locator;
  readonly addressOption: Locator;
  readonly workLocationCombobox: Locator;
  readonly workLocationOption: Locator;
  readonly startDateButton: Locator;
  readonly dateCell: Locator;
  readonly nextButton: Locator;
  readonly unionRadio: Locator;
  readonly unionCombobox: Locator;
  readonly actorsEquityOption: Locator;
  readonly jobTitleCombobox: Locator;
  readonly principalActorOption: Locator;
  readonly roleNameInput: Locator;
  readonly saveButton: Locator;
  readonly k401Checkbox: Locator;
  readonly contributionInput: Locator;
  readonly saveFirstButton: Locator;
  readonly earningCodeInput: Locator;
  readonly salaryRehearsalOption: Locator;
  readonly salaryPerformanceOption: Locator;
  readonly costCodeInput: Locator;
  readonly addIncrementButton: Locator;
  readonly incrementInput0: Locator;
  readonly chorusPartOption: Locator;
  readonly incrementInput1: Locator;
  readonly chorusUnderstudyOption: Locator;
  readonly addAllowanceButton: Locator;
  readonly kitBoxOption: Locator;
  readonly allowanceAmountInput: Locator;
  readonly frequencyCombobox: Locator;
  readonly weekOption: Locator;
  readonly allowanceCostCode: Locator;
  readonly costCode4110Option: Locator;
  readonly removeAllowanceButton: Locator;
  readonly addAgentButton: Locator;
  readonly contactEmailInput: Locator;
  readonly entityNameInput: Locator;
  readonly agencyNameInput: Locator;
  readonly einInput: Locator;
  readonly primaryEmailInput: Locator;
  readonly agentConfirmCheckbox: Locator;
  readonly rehearsalFeeInput: Locator;
  readonly performanceFeeInput: Locator;
  readonly federalTaxCombobox: Locator;
  readonly sCorporationOption: Locator;
  readonly bankCombobox: Locator;
  readonly capitalOneOption: Locator;
  readonly accountHolderInput: Locator;
  readonly accountTypeCombobox: Locator;
  readonly savingsOption: Locator;
  readonly accountNumberInput: Locator;
  readonly confirmAccountInput: Locator;
  readonly inputFile: Locator;
  readonly addManagerButton: Locator;
  readonly managerAddressOption: Locator;
  readonly managerConfirmCheckbox: Locator;
  readonly managerRehearsalFeeInput: Locator;
  readonly managerPerformanceFeeInput: Locator;
  readonly llcOption: Locator;
  readonly llcTaxCombobox: Locator;
  readonly cCorporationOption: Locator;
  readonly jpMorganOption: Locator;
  readonly managerAccountHolderInput: Locator;
  readonly managerAccountNumberInput: Locator;
  readonly managerConfirmAccountInput: Locator;
  readonly dollarAmountInput: Locator;
  readonly nyTaxForm: Locator;
  readonly filingStatusInput: Locator;
  readonly marriedOption: Locator;
  readonly employeeBankCombobox: Locator;
  readonly employeeAccountHolderInput: Locator;
  readonly employeeAccountTypeCombobox: Locator;
  readonly employeeAccountNumberInput: Locator;
  readonly employeeConfirmAccountInput: Locator;
  readonly w4Row: Locator;
  readonly finishButton: Locator;
  readonly allowanceCategoryCombobox: Locator;
  readonly payeesLink: Locator;
  readonly addPayeeButton: Locator;
  readonly manuallyEnterEmployeeOption: Locator;
  readonly loanOutHeading: Locator;
  readonly individualSoleProprietorOption: Locator;
  readonly tradeNameInput: Locator;
  readonly exemptPayeeCodeInput: Locator;
  readonly fatcaExemptionInput: Locator;
  readonly accountNumberListInput: Locator;
  readonly vendorHeading: Locator;
  readonly contractorHeading: Locator;
  readonly loanoutIndividualForm: Locator;
  readonly loanoutMonth: Locator;
  readonly loanoutDay: Locator;
  readonly loanoutYear: Locator;
  readonly loanoutAddress: Locator;
  readonly loanOutAddressOption1: Locator;
  readonly entityRadio: Locator;
  readonly contractorAddressOption: Locator;
  readonly loanOutAddressInput: Locator;
  readonly loanOutFirstNameInput: Locator;
  readonly loanOutLastNameInput: Locator;
  readonly agencyFirstNameInput: Locator;
  readonly agencyLastNameInput: Locator;
  readonly departmentCombobox: Locator;
  readonly addRateButton: Locator;
  readonly paymentRateAmountInput: Locator;
  readonly paymentRatePeriodCombobox: Locator;
  readonly incrementCategoryCombobox: Locator;
  readonly carAllowancesOption: Locator;
  readonly incrementAmountInput: Locator;
  readonly incrementFrequencyCombobox: Locator;

  constructor(private page: Page) {
    this.dataGenerator = new DataGenerator();
    this.bankUtils = new BankUtils();
    this.employeeData = this.dataGenerator.generateEmployeeData();
    this.agentData = this.dataGenerator.generateAgentData();
    this.managerData = this.dataGenerator.generateManagerData();
    this.loanOutData = this.dataGenerator.generateLoanOutData();
    this.contractorData = this.dataGenerator.generateContractorData();
    this.vendorData = this.dataGenerator.generateVendorData();

    this.emailInput = this.page.getByRole("combobox", {
      name: "Email Address *",
    });
    this.firstNameInput = this.page.getByRole("textbox", {
      name: "Legal First Name *",
    });
    this.lastNameInput = this.page.getByRole("textbox", {
      name: "Legal Last Name *",
    });
    this.dobMonthCombobox = this.page.getByPlaceholder("MM").first();
    this.dobDayCombobox = this.page.getByPlaceholder("DD").first();
    this.dobYearCombobox = this.page.getByPlaceholder("YYYY").first();
    this.genderCombobox = this.page.getByRole("combobox", { name: "Gender *" });
    this.maleOption = this.page.getByRole("option", {
      name: "Male",
      exact: true,
    });
    this.phoneInput = this.page.getByRole("textbox", {
      name: "Phone Number *",
    });
    this.ssnInput = this.page.getByRole("textbox", { name: "SSN *" });
    this.addressInput = this.page.getByRole("combobox", {
      name: "Address 1 *",
    });
    this.addressOption = this.page.getByRole("option", {
      name: "756 United States HWY, New Lebanon, NY 12125 US",
    });
    this.workLocationCombobox = this.page.getByRole("combobox", {
      name: "Work Location *",
    });
    this.workLocationOption = this.page.getByRole("option", {
      name: "630 Ninth Ave, Suite 401, New",
    });
    this.startDateButton = this.page
      .locator(
        ".MuiBox-root.css-1sagxii > .MuiStack-root.css-1i4rabj > .MuiStack-root.css-wi2vj9 > div > .MuiStack-root.css-nulqkv > .MuiStack-root.css-1f691hi > .MuiButtonBase-root",
      )
      .first();
    this.dateCell = this.page.getByRole("gridcell", {
      name: new Date().getDate().toString(),
      exact: true,
    });
    this.nextButton = this.page.getByRole("button", { name: "Next" });
    this.unionRadio = this.page.getByRole("radio", {
      name: "Union",
      exact: true,
    });
    this.unionCombobox = this.page.getByRole("combobox", { name: "Union *" });
    this.actorsEquityOption = this.page.getByRole("option", {
      name: "Actors' Equity Association",
    });
    this.jobTitleCombobox = this.page.getByRole("combobox", {
      name: "Job Title *",
    });
    this.principalActorOption = this.page.getByRole("option", {
      name: "Principal Actor",
      exact: true,
    });
    this.roleNameInput = this.page.getByRole("textbox", { name: "Role Name" });
    this.saveButton = this.page.getByRole("button", { name: "Save" });
    this.k401Checkbox = this.page.getByRole("checkbox", {
      name: "(k) Participation",
    });
    this.contributionInput = this.page.getByRole("textbox", {
      name: "(k) Contribution Percentage",
    });
    this.saveFirstButton = this.page
      .getByRole("button", { name: "Save" })
      .first();
    this.earningCodeInput = this.page.locator(
      '[id="payment_rates.0.earning_code-rhf-autocomplete"]',
    );
    this.salaryRehearsalOption = this.page.getByRole("option", {
      name: "Salary Rehearsal",
    });
    this.salaryPerformanceOption = this.page.getByRole("option", {
      name: "Salary Performance",
    });
    this.costCodeInput = this.page.locator(
      '[id="payment_rates.0.cost_code-rhf-autocomplete"]',
    );
    this.addIncrementButton = this.page.getByRole("button", {
      name: "Add Increment",
    });
    this.incrementInput0 = this.page.locator(
      '[id="increments.0.increment-rhf-autocomplete"]',
    );
    this.chorusPartOption = this.page.getByRole("option", {
      name: "Chorus Part Increment",
    });
    this.incrementInput1 = this.page.locator(
      '[id="increments.1.increment-rhf-autocomplete"]',
    );
    this.chorusUnderstudyOption = this.page.getByRole("option", {
      name: "Chorus Understudy Increment",
    });
    this.addAllowanceButton = this.page.getByRole("button", {
      name: "Add Allowance",
    });
    this.kitBoxOption = this.page.getByRole("option", {
      name: "Kit/Box Rental",
    });
    this.allowanceAmountInput = this.page.locator(
      'input[name="allowances.0.amount"]',
    );
    this.frequencyCombobox = this.page.locator(
      '[id="allowances.0.frequency-rhf-autocomplete"]',
    );
    this.weekOption = this.page.getByRole("option", { name: "Week" });
    this.allowanceCostCode = this.page.locator(
      '[id="allowances.0.cost_code-rhf-autocomplete"]',
    );
    this.costCode4110Option = this.page.getByRole("option", { name: "4110" });
    this.removeAllowanceButton = this.page.locator(
      "tr:nth-child(3) > .MuiTableCell-root.MuiTableCell-body.MuiTableCell-alignRight > .MuiBox-root > .MuiStack-root > .MuiButtonBase-root",
    );
    this.addAgentButton = this.page.getByRole("button", { name: "Add Agent" });
    this.contactEmailInput = this.page.getByRole("combobox", {
      name: "Contact Email *",
    });
    this.entityNameInput = this.page.getByRole("textbox", {
      name: "Entity Name *",
    });
    this.agencyNameInput = this.page.getByRole("textbox", {
      name: "Agency Name *",
    });
    this.agencyFirstNameInput = this.page.getByRole("textbox", {
      name: "First Name *",
    });
    this.agencyLastNameInput = this.page.getByRole("textbox", {
      name: "Last Name *",
    });
    this.einInput = this.page.getByRole("textbox", { name: "EIN *" });
    this.primaryEmailInput = this.page.getByRole("textbox", {
      name: "Email *",
    });
    this.agentConfirmCheckbox = this.page.getByRole("checkbox", {
      name: "I confirm that this Agent is",
    });
    this.rehearsalFeeInput = this.page.getByRole("textbox", {
      name: "Rehearsal Fee (%) *",
    });
    this.performanceFeeInput = this.page.getByRole("textbox", {
      name: "Performance Fee (%) *",
    });
    this.federalTaxCombobox = this.page.getByRole("combobox", {
      name: "Federal tax classification *",
    });
    this.sCorporationOption = this.page.getByRole("option", {
      name: "S Corporation",
    });
    this.bankCombobox = this.page.getByRole("combobox", {
      name: "Select Bank or Enter Manually",
    });
    this.capitalOneOption = this.page.getByRole("option", {
      name: "Capital One, N.A.",
    });
    this.accountHolderInput = this.page.getByRole("textbox", {
      name: "Account Holder Name *",
    });
    this.accountTypeCombobox = this.page.getByRole("combobox", {
      name: "Account Type *",
    });
    this.savingsOption = this.page.getByRole("option", { name: "Savings" });
    this.accountNumberInput = this.page.getByRole("textbox", {
      name: "Account Number *",
      exact: true,
    });
    this.confirmAccountInput = this.page.getByRole("textbox", {
      name: "Confirm Account Number *",
      exact: true,
    });
    this.addManagerButton = this.page.getByRole("button", {
      name: "Add Manager",
    });
    this.managerAddressOption = this.page.getByRole("option", {
      name: "Abbey Rd, Greig, NY 13345 US",
    });
    this.managerConfirmCheckbox = this.page.getByRole("checkbox", {
      name: "I confirm that this Manager is",
    });
    this.managerRehearsalFeeInput = this.page.getByRole("textbox", {
      name: "Rehearsal Fee (%) *",
    });
    this.managerPerformanceFeeInput = this.page.getByRole("textbox", {
      name: "Performance Fee (%) *",
    });
    this.llcOption = this.page.getByRole("option", {
      name: "Limited liability company",
    });
    this.llcTaxCombobox = this.page.getByRole("combobox", {
      name: "Limited liability company tax",
    });
    this.cCorporationOption = this.page.getByRole("option", {
      name: "C Corporation",
    });
    this.jpMorganOption = this.page.getByRole("option", {
      name: "JPMorgan Chase (Downstate)",
    });
    this.managerAccountHolderInput = this.page.getByRole("textbox", {
      name: "Account Holder Name *",
    });
    this.managerAccountNumberInput = this.page.getByRole("textbox", {
      name: "Account Number *",
      exact: true,
    });
    this.managerConfirmAccountInput = this.page.getByRole("textbox", {
      name: "Confirm Account Number *",
      exact: true,
    });
    this.dollarAmountInput = this.page.getByRole("textbox", {
      name: "Dollar amount to claim for",
    });
    this.nyTaxForm = this.page
      .locator("form")
      .filter({ hasText: "New York Tax" });
    this.filingStatusInput = this.nyTaxForm.locator(
      "#filing_status-rhf-autocomplete",
    );
    this.marriedOption = this.page.getByRole("option", {
      name: "Married, but withhold at",
    });
    this.employeeBankCombobox = this.page.getByRole("combobox", {
      name: "Select Bank or Enter Manually",
    });
    this.employeeAccountHolderInput = this.page.getByRole("textbox", {
      name: "Account Holder Name *",
    });
    this.employeeAccountTypeCombobox = this.page.getByRole("combobox", {
      name: "Account Type *",
    });
    this.employeeAccountNumberInput = this.page.getByRole("textbox", {
      name: "Account Number *",
      exact: true,
    });
    this.employeeConfirmAccountInput = this.page.getByRole("textbox", {
      name: "Confirm Account Number *",
      exact: true,
    });
    this.w4Row = this.page
      .getByRole("row", { name: "W 4 Employees Withholding" })
      .getByRole("button");
    this.finishButton = this.page.getByRole("button", { name: "Finish" });
    this.inputFile = this.page.locator('input[type="file"]');
    this.allowanceCategoryCombobox = this.page
      .locator('div:has-text("Allowances")')
      .first()
      .locator("table")
      .locator("tbody")
      .last()
      .locator("tr")
      .first()
      .locator("td")
      .first()
      .getByRole("combobox");
    this.payeesLink = this.page.getByRole("link", { name: "Payees" });
    this.addPayeeButton = this.page.getByRole("button", { name: "Add Payee" });
    this.manuallyEnterEmployeeOption = this.page.getByRole("menuitem", {
      name: "Manually enter employee",
    });
    this.loanOutHeading = this.page.getByRole("heading", { name: "Loan Out" });
    this.loanOutAddressInput = this.page
      .locator("form")
      .filter({ hasText: "Loanout's Entity" })
      .getByRole("combobox", { name: "Address 1 *" });
    this.individualSoleProprietorOption = this.page.getByRole("option", {
      name: "Individual/sole proprietor or",
    });
    this.tradeNameInput = this.page.getByRole("textbox", {
      name: "Trade name (DBA)",
    });
    this.exemptPayeeCodeInput = this.page.getByRole("textbox", {
      name: "Exempt payee code (if any)",
    });
    this.fatcaExemptionInput = this.page.getByRole("textbox", {
      name: "Exemption from FATCA",
    });
    this.accountNumberListInput = this.page.getByRole("textbox", {
      name: "List account number(s) here",
    });
    this.vendorHeading = this.page.getByRole("heading", { name: "Vendor" });
    this.contractorHeading = this.page.getByRole("heading", {
      name: "Contractor",
    });
    this.loanoutIndividualForm = this.page
      .locator("form")
      .filter({ hasText: "Loanout's Individual" });
    this.loanoutMonth = this.loanoutIndividualForm.getByPlaceholder("MM");
    this.loanoutDay = this.loanoutIndividualForm.getByPlaceholder("DD", {
      exact: true,
    });
    this.loanoutYear = this.loanoutIndividualForm.getByPlaceholder("YYYY");
    this.loanoutAddress = this.loanoutIndividualForm.getByPlaceholder(
      "Start typing an address...",
    );
    this.loanOutAddressOption1 = this.page.getByRole("option", {
      name: "456 Boston Post Rd, Windham",
    });
    this.entityRadio = this.page.getByRole("radio", { name: "Entity" });
    this.contractorAddressOption = this.page.getByRole("option", {
      name: "486 548 Orebed Rd, De Kalb",
    });
    this.loanOutFirstNameInput = this.page.getByRole("textbox", {
      name: "First Name *",
      exact: true,
    });
    this.loanOutLastNameInput = this.page.getByRole("textbox", {
      name: "Last Name *",
      exact: true,
    });
    this.departmentCombobox = this.page.getByRole("combobox", {
      name: "Department",
    });
    this.addRateButton = this.page.getByRole("button", {
      name: /Add Rate/,
    });
    this.paymentRateAmountInput = this.page
      .getByRole("table")
      .getByRole("row")
      .nth(1)
      .getByRole("textbox")
      .first();
    this.paymentRatePeriodCombobox = this.page.locator(
      '[id="payment_rates.0.period-rhf-autocomplete"]',
    );
    this.incrementCategoryCombobox = this.page
      .locator("table")
      .filter({ hasText: "Category" })
      .getByRole("row")
      .nth(1)
      .getByRole("combobox")
      .first();
    this.carAllowancesOption = this.page.getByRole("option", {
      name: "Car Allowances",
    });
    this.incrementAmountInput = this.page
      .locator("table")
      .filter({ hasText: "Category" })
      .getByRole("row")
      .nth(1)
      .getByRole("textbox")
      .first();
    this.incrementFrequencyCombobox = this.page.locator(
      '[id="increments.0.frequency-rhf-autocomplete"]',
    );
  }

  async fillEmployeeDetails() {
    await this.emailInput.fill(this.employeeData.email);
    await this.firstNameInput.fill(this.employeeData.firstName);
    await this.lastNameInput.fill(this.employeeData.lastName);
  }

  async selectDateOfBirth() {
    await this.dobMonthCombobox.click();
    await this.page.getByRole("option", { name: "05" }).click();
    await this.dobDayCombobox.click();
    await this.page.getByRole("option", { name: "15" }).click();
    await this.dobYearCombobox.click();
    await this.page.getByRole("option", { name: "2005" }).click();
  }

  async fillGenderAndPhone() {
    await this.genderCombobox.click();
    await this.maleOption.click();
    await this.phoneInput.fill(this.employeeData.phone);
  }

  async fillSSN() {
    await this.ssnInput.fill(this.employeeData.ssn);
  }

  async fillVendorSSN() {
    await this.ssnInput.fill(this.vendorData.ssn);
  }

  async fillContractorSSN() {
    await this.ssnInput.fill(this.contractorData.ssn);
  }

  async fillAddress() {
    await this.addressInput.fill("756");
    await this.addressOption.click();
  }

  async selectWorkLocation() {
    await this.workLocationCombobox.click();
    await this.workLocationOption.click();
  }

  async selectEmploymentStartDate() {
    await this.startDateButton.click();
    await this.dateCell.click();
  }

  async navigateToNextStep() {
    await this.page.waitForTimeout(5000);
    await this.nextButton.click();
  }

  async selectUnion() {
    await this.unionRadio.check();
  }

  async selectActorsEquity() {
    await this.unionCombobox.click();
    await this.actorsEquityOption.click();
  }

  async selectJobTitle() {
    await this.jobTitleCombobox.click();
    await this.principalActorOption.click();
  }

  async fillRoleName() {
    await this.roleNameInput.fill("Actor");
  }

  async save() {
    await this.saveButton.click();
    await this.page.waitForTimeout(5000);
  }

  async enable401k() {
    await this.k401Checkbox.check();
  }

  async setContributionPercentage() {
    await this.contributionInput.fill("20");
  }

  async saveFirst() {
    await this.saveFirstButton.click();
  }

  async selectEarningCode() {
    await this.earningCodeInput.click();
    const earningCodes = [
      this.salaryRehearsalOption,
      this.salaryPerformanceOption,
    ];
    await this.bankUtils.selectRandomOptionFromList(this.page, earningCodes);
  }

  async selectCostCode() {
    await this.selectRandomCostCode(this.costCodeInput);
  }

  async addFirstIncrement() {
    await this.addIncrementButton.click();
    await this.incrementInput0.click();
    await this.chorusPartOption.click();
  }

  async addSecondIncrement() {
    await this.addIncrementButton.click();
    await this.incrementInput1.click();
    await this.chorusUnderstudyOption.click();
  }

  async addAllowancesButton() {
    await this.addAllowanceButton.click();
  }

  async selectAllowanceCategory() {
    await this.allowanceCategoryCombobox.click();
    await this.kitBoxOption.click();
  }

  async fillAllowanceAmount() {
    await this.allowanceAmountInput.fill("45");
  }

  async selectAllowanceFrequency() {
    await this.frequencyCombobox.click();
    await this.weekOption.click();
  }

  async selectAllowanceCostCode() {
    await this.allowanceCostCode.click();
    const costCodeOptions = await this.page.getByRole("option").all();
    await this.bankUtils.selectRandomOptionFromList(this.page, costCodeOptions);
  }

  async clickAddAgent() {
    await this.addAgentButton.click();
  }

  async fillAgentContactDetails() {
    await this.contactEmailInput.fill(this.agentData.email);
    await this.agencyNameInput.fill(this.agentData.agencyName);
    await this.einInput.fill(this.agentData.ein);
  }

  async fillAgentAddress() {
    await this.addressInput.fill("756");
    await this.addressOption.click();
  }

  async fillAgentPersonalInfo() {
    await this.primaryEmailInput.fill(this.agentData.email);
    await this.agencyFirstNameInput.fill(this.agentData.firstName);
    await this.agencyLastNameInput.fill(this.agentData.lastName);
  }

  async confirmAgent() {
    await this.agentConfirmCheckbox.check();
  }

  async fillAgentFees() {
    await this.rehearsalFeeInput.fill(this.agentData.rehearsalFee);
    await this.performanceFeeInput.fill(this.agentData.performanceFee);
  }

  async selectAgentTaxClassification() {
    await this.federalTaxCombobox.click();
    await this.sCorporationOption.click();
  }

  async selectAgentBank() {
    await this.bankCombobox.click();
    await this.capitalOneOption.click();
  }

  async fillAgentAccountHolder() {
    await this.accountHolderInput.fill(
      `${this.agentData.firstName} ${this.agentData.lastName}`,
    );
  }

  async selectAgentAccountType() {
    await this.accountTypeCombobox.click();
    await this.savingsOption.click();
  }

  async fillAgentAccountNumber() {
    await this.accountNumberInput.fill(this.agentData.accountNumber);
    await this.confirmAccountInput.fill(this.agentData.accountNumber);
  }

  async uploadAgentDocuments() {
    await this.inputFile.first().setInputFiles("artifacts/w-9.pdf");
    await this.page.waitForTimeout(7000);
    await this.inputFile.first().setInputFiles("artifacts/w-9.pdf");
    await this.page.waitForTimeout(7000);
  }

  async clickAddManager() {
    await this.addManagerButton.click();
  }

  async fillManagerContactDetails() {
    await this.contactEmailInput.fill(this.managerData.email);
    await this.agencyNameInput.fill(this.managerData.agencyName);
    await this.einInput.fill(this.managerData.ein);
  }

  async fillManagerAddress() {
    await this.addressInput.fill("756");
    await this.addressOption.click();
  }

  async fillManagerPersonalInfo() {
    await this.primaryEmailInput.fill(this.managerData.email);
    await this.agencyFirstNameInput.fill(this.managerData.firstName);
    await this.agencyLastNameInput.fill(this.managerData.lastName);
  }

  async confirmManager() {
    await this.managerConfirmCheckbox.check();
  }

  async fillManagerFees() {
    await this.managerRehearsalFeeInput.fill(this.managerData.rehearsalFee);
    await this.managerPerformanceFeeInput.fill(this.managerData.performanceFee);
  }

  async selectManagerTaxClassification() {
    await this.federalTaxCombobox.click();
    await this.llcOption.click();
  }

  async selectLLCTaxClassification() {
    await this.llcTaxCombobox.click();
    await this.cCorporationOption.click();
  }

  async selectManagerBank() {
    await this.bankCombobox.click();
    await this.jpMorganOption.click();
  }

  async fillManagerAccountHolder() {
    await this.managerAccountHolderInput.fill(
      `${this.managerData.firstName} ${this.managerData.lastName}`,
    );
  }

  async selectManagerAccountType() {
    await this.accountTypeCombobox.click();
    await this.savingsOption.click();
  }

  async fillManagerAccountNumber() {
    await this.managerAccountNumberInput.fill(this.managerData.accountNumber);
    await this.managerConfirmAccountInput.fill(this.managerData.accountNumber);
  }

  async fillDollarAmount() {
    await this.dollarAmountInput.fill("78");
  }

  async selectFilingStatus() {
    await this.filingStatusInput.click();
    await this.marriedOption.click();
  }

  async selectEmployeeBank() {
    await this.employeeBankCombobox.click();
    await this.capitalOneOption.click();
  }

  async fillEmployeeAccountHolder() {
    await this.employeeAccountHolderInput.fill(
      `${this.employeeData.firstName} ${this.employeeData.lastName}`,
    );
  }

  async selectEmployeeAccountType() {
    await this.employeeAccountTypeCombobox.click();
    await this.savingsOption.click();
  }

  async fillEmployeeAccountNumber() {
    await this.employeeAccountNumberInput.fill(this.employeeData.accountNumber);
    await this.employeeConfirmAccountInput.fill(
      this.employeeData.accountNumber,
    );
  }

  async uploadEmployeeDocuments() {
    await this.inputFile.nth(0).setInputFiles("artifacts/w-9.pdf");
    await this.page.waitForTimeout(7000);
    await this.inputFile.nth(0).setInputFiles("artifacts/w-9.pdf");
    await this.page.waitForTimeout(7000);
    await this.inputFile.nth(0).setInputFiles("artifacts/w-9.pdf");
    await this.page.waitForTimeout(7000);
  }
  async finish() {
    await this.finishButton.click();
  }

  async fillLoanOutContactDetails() {
    await this.contactEmailInput.fill(this.loanOutData.email);
    await this.entityNameInput.fill(this.loanOutData.entityName);
    await this.einInput.fill(this.loanOutData.ein);
  }

  async fillLoanOutAddress() {
    await this.loanOutAddressInput.fill("756");
    await this.addressOption.click();
  }

  async fillLoanOutPersonalInfo() {
    await this.primaryEmailInput.fill(this.loanOutData.email);
    await this.loanOutFirstNameInput.fill(this.loanOutData.firstName);
    await this.loanOutLastNameInput.fill(this.loanOutData.lastName);
  }

  async fillLoanOutBirthDate() {
    await this.loanoutMonth.fill("12");
    await this.loanoutDay.fill("15");
    await this.loanoutYear.fill("2005");
  }

  async loanOutBasicAddressInput() {
    await this.loanoutAddress.fill("456");
    await this.loanOutAddressOption1.click();
  }

  async navigateToPayees() {
    await this.payeesLink.click();
    await this.addPayeeButton.click();
    await this.manuallyEnterEmployeeOption.click();
  }

  async selectLoanOut() {
    await this.loanOutHeading.click();
  }

  async selectTaxClassification() {
    await this.federalTaxCombobox.click();
    await this.individualSoleProprietorOption.click();
  }

  async fillTaxDetails() {
    await this.tradeNameInput.fill(this.contractorData.tradeName);
    await this.exemptPayeeCodeInput.fill(this.contractorData.exemptPayeeCode);
    await this.fatcaExemptionInput.fill(this.contractorData.fatcaExemption);
    await this.accountNumberListInput.fill("25");
  }

  async selectVendor() {
    await this.vendorHeading.click();
  }

  async uploadLoanoutDocuments() {
    await this.inputFile.nth(0).setInputFiles("artifacts/w-9.pdf");
    await this.page.waitForTimeout(7000);
    await this.inputFile.nth(1).setInputFiles("artifacts/w-9.pdf");
    await this.page.waitForTimeout(7000);
  }

  async selectContractor() {
    await this.contractorHeading.click();
  }

  async selectEntityType() {
    await this.entityRadio.check();
  }

  async fillContractorContactDetails() {
    await this.contactEmailInput.fill(this.contractorData.email);
    await this.entityNameInput.fill(this.contractorData.entityName);
    await this.einInput.fill(this.contractorData.ein);
  }

  async fillVendorContactDetails() {
    await this.contactEmailInput.fill(this.vendorData.email);
    await this.entityNameInput.fill(this.vendorData.entityName);
    await this.einInput.fill(this.vendorData.ein);
  }

  async fillContractorAddress() {
    await this.addressInput.fill("486");
    await this.contractorAddressOption.click();
  }

  async fillPersonalInfo() {
    await this.primaryEmailInput.fill(this.employeeData.email);
    await this.agencyFirstNameInput.fill(this.employeeData.firstName);
    await this.agencyLastNameInput.fill(this.employeeData.lastName);
  }

  async selectContractorWorkLocation() {
    await this.workLocationCombobox.click();
    await this.workLocationOption.click();
  }
  async selectTBDJobTitle() {
    await this.jobTitleCombobox.fill("T");
    await this.page.waitForTimeout(2000);
    const jobTitleOptions = await this.page.getByRole("option").all();
    await this.bankUtils.selectRandomOptionFromList(this.page, jobTitleOptions);
  }

  async selectDepartment() {
    await this.departmentCombobox.click();
    const departmentOptions = await this.page.getByRole("option").all();
    await this.bankUtils.selectRandomOptionFromList(
      this.page,
      departmentOptions,
    );
  }

  async addPaymentRate() {
    await this.addRateButton.click();
    await this.paymentRateAmountInput.fill("7885");
    await this.selectRandomPeriod();
    await this.earningCodeInput.click();
    await this.salaryRehearsalOption.click();
    await this.selectRandomCostCode(this.costCodeInput);
  }

  async addAllowanceIncrement() {
    await this.addIncrementButton.click();
    await this.incrementCategoryCombobox.fill("Car Allowances");
    await this.incrementAmountInput.fill("785");
    await this.incrementFrequencyCombobox.click();
    await this.weekOption.click();
  }

  // Methods with mock data parameters
  async fillEmployeeDetailsWithData(
    email: string,
    firstName: string,
    lastName: string,
  ) {
    await this.emailInput.fill(email);
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
  }

  async fillPhoneWithData(phone: string) {
    await this.phoneInput.fill(phone);
  }

  async fillSSNWithData(ssn: string) {
    await this.ssnInput.fill(ssn);
  }

  async selectUnionWithData(union: string) {
    await this.unionCombobox.click();
    await this.page.getByRole("option", { name: union }).click();
  }

  async selectJobTitleWithData(jobTitle: string) {
    await this.jobTitleCombobox.click();
    await this.page
      .getByRole("option", { name: jobTitle, exact: true })
      .click();
  }

  async fillRoleNameWithData(roleName: string) {
    await this.roleNameInput.fill(roleName);
  }

  async setContributionPercentageWithData(contribution: string) {
    await this.contributionInput.fill(contribution.replace("%", ""));
  }

  async addIncrementWithData(index: number, incrementName: string) {
    await this.addIncrementButton.click();
    await this.page
      .locator(`[id="increments.${index}.increment-rhf-autocomplete"]`)
      .click();
    await this.page.getByRole("option", { name: incrementName }).click();
  }

  async fillAgentContactDetailsWithData(
    email: string,
    agencyName: string,
    ein: string,
  ) {
    await this.contactEmailInput.fill(email);
    await this.agencyNameInput.fill(agencyName);
    await this.einInput.fill(ein);
  }

  async fillAgentPersonalInfoWithData(
    email: string,
    firstName: string,
    lastName: string,
  ) {
    await this.primaryEmailInput.fill(email);
    await this.agencyFirstNameInput.fill(firstName);
    await this.agencyLastNameInput.fill(lastName);
  }

  async fillAgentFeesWithData(rehearsalFee: string, performanceFee: string) {
    await this.rehearsalFeeInput.fill(rehearsalFee.replace("%", ""));
    await this.performanceFeeInput.fill(performanceFee.replace("%", ""));
  }

  async selectBankWithData(bankName: string) {
    await this.bankCombobox.click();
    await this.page.getByRole("option", { name: bankName }).click();
  }

  async fillAccountHolderWithData(firstName: string, lastName: string) {
    await this.accountHolderInput.fill(`${firstName} ${lastName}`);
  }

  async fillAccountNumberWithData(accountNumber: string) {
    await this.accountNumberInput.fill(accountNumber);
    await this.confirmAccountInput.fill(accountNumber);
  }

  async fillManagerContactDetailsWithData(
    email: string,
    agencyName: string,
    ein: string,
  ) {
    await this.fillAgentContactDetailsWithData(email, agencyName, ein);
  }

  async fillManagerPersonalInfoWithData(
    email: string,
    firstName: string,
    lastName: string,
  ) {
    await this.fillAgentPersonalInfoWithData(email, firstName, lastName);
  }

  async fillManagerFeesWithData(rehearsalFee: string, performanceFee: string) {
    await this.managerRehearsalFeeInput.fill(rehearsalFee.replace("%", ""));
    await this.managerPerformanceFeeInput.fill(performanceFee.replace("%", ""));
  }

  async fillManagerAccountHolderWithData(firstName: string, lastName: string) {
    await this.managerAccountHolderInput.fill(`${firstName} ${lastName}`);
  }

  async fillManagerAccountNumberWithData(accountNumber: string) {
    await this.managerAccountNumberInput.fill(accountNumber);
    await this.managerConfirmAccountInput.fill(accountNumber);
  }

  async fillDollarAmountWithData(amount: string) {
    await this.dollarAmountInput.fill(amount.replace("$", ""));
  }

  async selectEmployeeBankWithData(bankName: string) {
    await this.employeeBankCombobox.click();
    await this.page.getByRole("option", { name: bankName }).click();
  }

  async fillEmployeeAccountHolderWithData(firstName: string, lastName: string) {
    await this.employeeAccountHolderInput.fill(`${firstName} ${lastName}`);
  }

  async selectEmployeeAccountTypeWithData(accountType: string) {
    await this.employeeAccountTypeCombobox.click();
    await this.page.getByRole("option", { name: accountType }).click();
  }

  async fillEmployeeAccountNumberWithData(accountNumber: string) {
    await this.employeeAccountNumberInput.fill(accountNumber);
    await this.employeeConfirmAccountInput.fill(accountNumber);
  }

  private async selectRandomCostCode(costCodeInput: Locator) {
    await costCodeInput.click();
    const costCodeOptions = await this.page.getByRole("option").all();
    await this.bankUtils.selectRandomOptionFromList(this.page, costCodeOptions);
  }

  private async selectRandomPeriod() {
    await this.paymentRatePeriodCombobox.click();
    const periodOptions = await this.page.getByRole("option").all();
    await this.bankUtils.selectRandomOptionFromList(this.page, periodOptions);
  }

  async verifyTableHeaders(): Promise<string[]> {
    await this.page.waitForSelector('table');
    const headers = await this.page
      .locator('table thead th')
      .allTextContents();
    return headers.map(h => h.trim()).filter(Boolean);
  }

  async getTableRowCount(): Promise<number> {
    await this.page.waitForSelector('table');
    return await this.page.locator('table tbody tr').count();
  }

  async setRowsPerPage(rows: string): Promise<void> {
    await this.page.getByRole('combobox', { name: /rows per page/i }).click();
    await this.page.getByRole('option', { name: rows }).click();
  }

  async clickFilterButton(): Promise<void> {
    await this.page.getByRole('button', { name: /filter/i }).click();
  }

  async selectFilterColumn(columnName: string): Promise<void> {
    await this.page.getByRole('combobox').first().click();
    await this.page.getByRole('option', { name: columnName }).click();
  }

  async selectRandomFilterValue(): Promise<string> {
    await this.page.getByRole('combobox').last().click();
    const options = this.page.getByRole('option');
    const count = await options.count();
    if (count === 0) return '';
    const index = count > 1 ? 1 : 0;
    const value = await options.nth(index).textContent();
    await options.nth(index).click();
    return value?.trim() ?? '';
  }

  async getFilterText(): Promise<string> {
    const chip = this.page.locator('.MuiChip-label, [data-testid="filter-text"]').first();
    return (await chip.textContent())?.trim() ?? '';
  }

  async clickClearAll(): Promise<void> {
    await this.page.getByRole('button', { name: /clear all/i }).click();
  }

  async nameText(): Promise<string> {
    return (
      (await this.page.locator('tbody tr:first-child td:first-child').textContent())
        ?.trim() ?? ''
    );
  }

  async getTabCount(tabName: string): Promise<number> {
    const text = await this.page
      .getByRole('tab', { name: new RegExp(tabName, 'i') })
      .textContent();
    const match = text?.match(/\d+/);
    return match ? Number(match[0]) : 0;
  }

  async clickEmployeeTab() {
    await this.clickTab('employee');
  }

  async clickLoanOutTab() {
    await this.clickTab('loan out');
  }

  async clickVendorsTab() {
    await this.clickTab('vendors');
  }

  async clickContractorsTab() {
    await this.clickTab('contractors');
  }

  private async clickTab(name: string): Promise<void> {
    await this.page.getByRole('tab', { name: new RegExp(name, 'i') }).click();
  }
}
