import * as crypto from "node:crypto";
import * as path from "node:path";
import {
  Page,
  Locator,
  DataGenerator,
  BankUtils,
  FileUtils,
} from "../utils/index";
import { LoginPage } from "./common/loginPage";
export class DashboardPage {
  readonly dataGenerator = new DataGenerator();
  readonly bankUtils = new BankUtils();
  readonly companyData = this.dataGenerator.generateCompanyData();
  readonly feinInput: Locator;
  readonly address1Input: Locator;
  readonly address2Input: Locator;
  readonly cityInput: Locator;
  readonly zipCodeInput: Locator;
  readonly llcTaxCombobox: Locator;
  readonly checkNumberInput: Locator;
  readonly bankCombobox: Locator;
  readonly accountNumberInput: Locator;
  readonly confirmAccountInput: Locator;
  readonly accountTypeCombobox: Locator;
  readonly authorizeCheckbox: Locator;
  readonly saveButton: Locator;
  readonly entityName: Locator;
  readonly combobox: Locator;
  readonly addNewCompanyOption: Locator;
  readonly registerButton: Locator;
  readonly entityTypeCombobox: Locator;
  readonly roleTitleCombobox: Locator;
  readonly linkBankAccountText: Locator;
  readonly startButton: Locator;
  readonly bankNameInput: Locator;
  readonly routingNumberACHInput: Locator;
  readonly routingNumberWireInput: Locator;
  readonly fileInput: Locator;
  readonly phoneInput: Locator;
  readonly configureSignaturesText: Locator;
  readonly signaturesStartButton: Locator;
  readonly unionRadio: Locator;
  readonly unionCombobox: Locator;
  readonly agreementTypeCombobox: Locator;
  readonly musicalDramaticCombobox: Locator;
  readonly aeaEmployerIdInput: Locator;
  readonly aeaProductionTitleInput: Locator;
  readonly aeaBusinessRepInput: Locator;
  readonly setupUnionsText: Locator;
  readonly setupUnionsStartButton: Locator;
  readonly singleRadio: Locator;
  public filledEntityName: string = "";
  readonly sendToGreenroomButton: Locator;
  readonly sendToGreenRoomHelperText: Locator;
  readonly accountButton: Locator;
  readonly logoutButton: Locator;
  readonly companiesLink: Locator;
  readonly searchCompanyInput: Locator;
  readonly startReviewButton: Locator;
  readonly approveButton: Locator;
  readonly rejectButton: Locator;
  readonly clearButton: Locator;
  readonly payFrequencyCombobox: Locator;
  readonly payPeriodCombobox: Locator;
  readonly actorsEquityOption: Locator;
  readonly companyStatusText: Locator;
  readonly companyApprovedText: Locator;
  readonly approvedStatusText: Locator;
  readonly requiredSectionsText: Locator;
  readonly customizeYourChartofAccountsStartButton: Locator;
  readonly customizeYourChartofAccountsText: Locator;
  readonly setUpCodes: Locator;
  readonly downloandCsv: Locator;
  readonly noUploadMyOwn: Locator;
  readonly onboardPeopleStartButton: Locator;
  readonly onboardPeopleSkipButton: Locator;
  readonly inviteOtherPayrollAdminsSkipButton: Locator;
  readonly inviteOtherPayrollAdminsStartButton: Locator;
  readonly notificationBellIcon: Locator;
  readonly notificationsPanel: Locator;
  readonly allTab: Locator;
  readonly unreadTab: Locator;
  readonly viewAllButton: Locator;
  readonly notificationsList: Locator;
  readonly configureTaxParametersText: Locator;
  readonly configureTaxParametersStartButton: Locator;
  readonly nyWithholdingIdInput: Locator;
  readonly nyWithholdingTaxInput: Locator;
  readonly nyMctmtAccountInput: Locator;
  readonly nyMctmtZone1Combobox: Locator;
  readonly nyMctmtZone2Combobox: Locator;
  readonly tasksCompletedText: Locator;
  readonly draftReadyText: Locator;
  readonly submissionPendingText: Locator;
  readonly customizeChartOfAccountsSection: Locator;
  readonly customizeChartOfAccountsSkipButton: Locator;
  readonly customizeChartSkippedText: Locator;
  readonly invitePayrollAdminsSkippedText: Locator;
  readonly reviewProcessCompletedText: Locator;
  readonly filingAuthorizationstartButton: Locator;
  readonly bankAuthorizationstartButton: Locator;
  readonly filingAuthorizationIframe: Locator;
  readonly bankAuthorizationIframe: Locator;
  readonly manualCheckbox: Locator;
  readonly continueButton: Locator;
  readonly federalForm8655: Locator;
  readonly signAndSubmitButton: Locator;
  readonly nyTr579WtHeading: Locator;
  readonly nyTr2000Heading: Locator;
  readonly authorizeButton: Locator;
  readonly closeButton: Locator;
  readonly projectStartDateButton: Locator;
  readonly reviewNotesInput: Locator;
  readonly companyRejectedText: Locator;
  readonly companyChangesRequestedText: Locator;
  readonly submissionNeedsAttentionText: Locator;
  readonly resubmitForReviewButton: Locator;
  readonly runPayrollButton: Locator;
  readonly emailinput: Locator;
  readonly nameInput: Locator;
  readonly lastNameInput: Locator;
  readonly sendInvitationButton: Locator;

  constructor(private page: Page) {
    this.entityName = this.page.getByRole("textbox", { name: "Entity Name" });
    this.feinInput = this.page.getByRole("textbox", { name: "FEIN" });
    this.address1Input = this.page.getByRole("combobox", {
      name: "Address 1 *",
    });
    this.address2Input = this.page.getByRole("textbox", { name: "Address 2" });
    this.cityInput = this.page.getByRole("textbox", { name: "City" });
    this.zipCodeInput = this.page.getByRole("textbox", { name: "Zip Code" });
    this.checkNumberInput = this.page.getByRole("textbox", {
      name: "Check Number",
    });
    this.llcTaxCombobox = this.page.getByRole("combobox", {
      name: "LLC tax classification",
    });

    this.bankCombobox = this.page.getByRole("combobox", { name: "Bank" });
    this.accountNumberInput = this.page.getByRole("textbox", {
      name: "Account Number",
      exact: true,
    });
    this.confirmAccountInput = this.page.getByRole("textbox", {
      name: "Confirm Account Number",
    });
    this.accountTypeCombobox = this.page.getByRole("combobox", {
      name: "Account Type",
    });
    this.authorizeCheckbox = this.page.getByRole("checkbox", {
      name: "Authorize",
    });
    this.saveButton = this.page.getByRole("button", { name: "Save" });

    this.combobox = this.page.getByRole("combobox").first();
    this.addNewCompanyOption = this.page
      .locator('[role="option"]')
      .filter({ hasText: "Add New Company" });
    this.registerButton = this.page.getByRole("button", { name: "Register" });
    this.entityTypeCombobox = this.page.getByRole("combobox", {
      name: "Entity Type",
    });
    this.roleTitleCombobox = this.page.getByRole("combobox", {
      name: "Role/Title",
    });
    this.phoneInput = this.page.getByRole("textbox", { name: "Phone Number" });
    this.linkBankAccountText = this.page.getByText("Link Bank Account");
    this.startButton = this.page
      .locator("text=Link Bank Account")
      .locator("xpath=../..")
      .getByRole("button", { name: "Start" });
    this.bankNameInput = this.page.getByRole("textbox", { name: "Bank Name" });
    this.routingNumberACHInput = this.page.getByRole("textbox", {
      name: "Routing Number (ACH)",
    });
    this.routingNumberWireInput = this.page.getByRole("textbox", {
      name: "Routing Number (Wire)",
    });
    this.fileInput = this.page.locator('input[type="file"]');
    this.configureSignaturesText = this.page.getByText(
      "Configure Check Signatures",
    );
    this.signaturesStartButton = this.page
      .locator("text=Configure Check Signatures")
      .locator("../..")
      .getByRole("button", { name: "Start" });
    this.singleRadio = this.page.getByRole("radio", { name: "Single" });

    this.unionRadio = this.page.getByRole("radio", {
      name: "Union",
      exact: true,
    });
    this.unionCombobox = this.page.getByRole("combobox", { name: "Union" });
    this.agreementTypeCombobox = this.page.getByRole("combobox", {
      name: "Agreement Type",
    });
    this.musicalDramaticCombobox = this.page.getByRole("combobox", {
      name: "Musical or Dramatic",
    });
    this.aeaEmployerIdInput = this.page.getByRole("textbox", {
      name: "AEA Employer ID",
    });
    this.aeaProductionTitleInput = this.page.getByRole("textbox", {
      name: "AEA Production Title",
    });
    this.aeaBusinessRepInput = this.page.getByRole("textbox", {
      name: "AEA Business Rep",
    });
    this.setupUnionsText = this.page.getByText("Set Up Unions").first();
    this.setupUnionsStartButton = this.page
      .locator("text=Set Up Unions")
      .locator("xpath=../..")
      .getByRole("button", { name: "Start" });
    this.sendToGreenroomButton = this.page.getByRole("button", {
      name: "Send to Greenroom for Review",
    });
    this.sendToGreenRoomHelperText = this.page.getByText(
      "Please complete all required sections before submission.",
    );
    this.accountButton = this.page.getByRole("button", {
      name: "Account button",
    });
    this.logoutButton = this.page.getByRole("button", { name: "Logout" });
    this.companiesLink = this.page.getByRole("link", { name: "Companies" });
    this.searchCompanyInput = this.page.getByRole("textbox", {
      name: "Search Company by name or",
    });
    this.startReviewButton = this.page.getByRole("button", {
      name: "Start Review",
    });
    this.approveButton = this.page.getByRole("button", { name: "Approve" });
    this.rejectButton = this.page.getByRole("button", {
      name: "Request Changes",
    });
    this.clearButton = this.page.getByRole("button", { name: "Clear" });
    this.payFrequencyCombobox = this.page.getByRole("combobox", {
      name: "Pay Frequency",
    });
    this.payPeriodCombobox = this.page.getByRole("combobox", {
      name: "Pay Period",
    });
    this.actorsEquityOption = this.page.getByRole("option", {
      name: "Actors' Equity Association",
    });
    this.companyStatusText = this.page.getByText(
      "Your company has been approved! You can now start using TrackC.",
    );
    this.companyApprovedText = this.page.getByText("Company Approved");
    this.approvedStatusText = this.page.getByText("Approved");
    this.requiredSectionsText = this.page.getByText(
      "Please complete all required sections before submission",
    );

    this.customizeYourChartofAccountsStartButton = this.page
      .locator("text=Customize Your Chart of Accounts")
      .locator("xpath=../..")
      .getByRole("button", { name: "Start" });
    this.customizeYourChartofAccountsText = this.page.getByText(
      "Customize Your Chart of Accounts",
    );
    this.setUpCodes = this.page.getByRole("button", { name: "Setup Codes" });
    this.downloandCsv = this.page.getByRole("button", { name: "Download" });
    this.noUploadMyOwn = this.page.getByRole("radio", {
      name: "No, upload my own",
    });
    this.onboardPeopleStartButton = this.page
      .locator("text=Onboard People and Organizations")
      .locator("xpath=../..")
      .getByRole("button", { name: "Start" });
    this.onboardPeopleSkipButton = this.page
      .locator("text=Customize Your Chart of Accounts")
      .locator("xpath=../..")
      .getByRole("button", { name: /Skip/ });
    this.inviteOtherPayrollAdminsSkipButton = this.page
      .locator("text=Invite Other Payroll Admins")
      .locator("xpath=../..")
      .getByRole("button", { name: /Skip/ });
    this.inviteOtherPayrollAdminsStartButton = this.page
      .locator("text=Invite Other Payroll Admins")
      .locator("xpath=../..")
      .getByRole("button", { name: "Start" });
    this.notificationBellIcon = this.page.getByRole("button", {
      name: "Notifications",
    });
    this.notificationsPanel = this.page.locator(
      '[data-testid="notifications-panel"]',
    );
    this.allTab = this.page.getByRole("tab", { name: "All" });
    this.unreadTab = this.page.getByRole("tab", { name: "Unread" });
    this.viewAllButton = this.page.getByRole("button", { name: "View All" });
    this.notificationsList = this.page.locator(
      '[data-testid="notifications-list"]',
    );
    this.configureTaxParametersText = this.page.getByText(
      "Configure Tax Parameters",
    );
    this.configureTaxParametersStartButton = this.page
      .locator("text=Configure Tax Parameters")
      .locator("xpath=../..")
      .getByRole("button", { name: "Start" });
    this.nyWithholdingIdInput = this.page.getByRole("textbox", {
      name: "New York Withholding Identification Number",
    });
    this.nyWithholdingTaxInput = this.page.getByRole("textbox", {
      name: "New York Withholding Tax",
    });
    this.nyMctmtAccountInput = this.page.getByRole("textbox", {
      name: "NY MCTMT Account Number",
    });
    this.nyMctmtZone1Combobox = this.page.getByRole("combobox", {
      name: "NY MCTMT Rate for Zone 1",
    });
    this.nyMctmtZone2Combobox = this.page.getByRole("combobox", {
      name: "NY MCTMT Rate for Zone 2",
    });
    this.tasksCompletedText = this.page.getByText("100% completed");
    this.draftReadyText = this.page.getByText(
      "Your draft is ready for submission",
    );
    this.submissionPendingText = this.page.getByText(
      "Your submission has been received and is pending review",
    );
    this.reviewProcessCompletedText = this.page.getByText(
      "Review process completed",
    );
    this.customizeChartOfAccountsSection = this.page
      .locator("text=Customize Your Chart of Accounts")
      .locator("..")
      .locator("..");
    this.customizeChartOfAccountsSkipButton =
      this.customizeChartOfAccountsSection.getByRole("button", {
        name: /Skip/,
      });
    this.customizeChartSkippedText = this.page
      .locator("text=Customize Your Chart of Accounts")
      .locator("xpath=../..")
      .getByText("Skipped", { exact: true });
    this.invitePayrollAdminsSkippedText = this.page
      .locator("text=Invite Other Payroll Admins")
      .locator("xpath=../..")
      .getByText("Skipped", { exact: true });
    this.filingAuthorizationstartButton = this.page
      .locator("text=Filing Authorization")
      .locator("xpath=../..")
      .getByRole("button", { name: "Start" });
    this.bankAuthorizationstartButton = this.page
      .locator("text=Bank Authorization")
      .locator("xpath=../..")
      .getByRole("button", { name: "Start" });
    this.filingAuthorizationIframe = this.page.locator(
      'iframe[title="Filing Authorization"]',
    );
    this.bankAuthorizationIframe = this.page.locator(
      'iframe[title="Bank Authorization"]',
    );
    this.manualCheckbox = this.filingAuthorizationIframe
      .contentFrame()
      .getByTestId("manual-checkbox");
    this.continueButton = this.filingAuthorizationIframe
      .contentFrame()
      .getByTestId("continue-button");
    this.federalForm8655 = this.filingAuthorizationIframe
      .contentFrame()
      .locator("div")
      .filter({ hasText: /^Federal Form 8655$/ })
      .nth(1);
    this.signAndSubmitButton = this.filingAuthorizationIframe
      .contentFrame()
      .getByRole("button", { name: "Sign and Submit" });
    this.nyTr579WtHeading = this.filingAuthorizationIframe
      .contentFrame()
      .getByRole("heading", { name: "New York TR-579-WT" });
    this.nyTr2000Heading = this.filingAuthorizationIframe
      .contentFrame()
      .getByRole("heading", { name: "New York TR-2000" });
    this.authorizeButton = this.bankAuthorizationIframe
      .contentFrame()
      .getByRole("button", { name: "Authorize" });
    this.closeButton = this.page.getByRole("button", { name: "close" });
    this.projectStartDateButton = this.page
      .locator(
        ".MuiBox-root.css-1sagxii > .MuiStack-root.css-1i4rabj > .MuiStack-root.css-wi2vj9 > div > .MuiStack-root.css-nulqkv > .MuiStack-root.css-1f691hi > .MuiButtonBase-root",
      )
      .first();
    this.reviewNotesInput = this.page.getByRole("textbox", {
      name: "Review Notes",
    });
    this.companyRejectedText = this.page.getByText(
      "Your company has been rejected.",
    );
    this.companyChangesRequestedText = this.page.getByRole("heading", {
      name: "Company Changes Requested",
    });
    this.submissionNeedsAttentionText = this.page.getByText(
      "Your submission needs attention. Please review and resubmit.",
    );
    this.resubmitForReviewButton = this.page.getByRole("button", {
      name: "Resubmit for Review",
    });
    this.runPayrollButton = this.page.getByRole("button", {
      name: "Run Payroll",
    });
    this.nameInput = this.page.getByRole('textbox', { name: 'First Name *' });
    this.lastNameInput = this.page.getByRole('textbox', { name: 'Last Name *' });
    this.emailinput = this.page.getByRole('textbox', { name: 'Email *' });
    this.sendInvitationButton = this.page.getByRole('button', { name: 'Send Invitation' })
  }

  async clickCompanyDropdown(): Promise<void> {
    await this.combobox.click();
  }

  async clickaddNewCompany(): Promise<void> {
    await this.addNewCompanyOption.click();
  }

  async clickRegisterButton(): Promise<void> {
    await this.registerButton.click();
  }

  async fillRandomEntityName(): Promise<void> {
    const uniqueId = Date.now() % 100;
    const name = `GreenRoom Soluttions LLC ${uniqueId.toString().padStart(2, "0")}`;
    await this.entityName.fill(name);
    this.filledEntityName = name;
    FileUtils.saveCompanyName(name);
  }

  async selectRandomEntityType(): Promise<void> {
    await this.entityTypeCombobox.click();
    const allOptions = await this.page.getByRole("option").all();
    const filteredOptions = [];
    for (const option of allOptions) {
      const text = await option.textContent();
      if (text && !text.includes("Single-member LLC/Sole Proprietor")) {
        filteredOptions.push(option);
      }
    }
    const randomIndex = crypto.randomInt(filteredOptions.length);
    const selectedOption = filteredOptions[randomIndex];
    const selectedText = await selectedOption.textContent();
    await selectedOption.click();

    if (selectedText === "Limited Liability Company") {
      await this.llcTaxCombobox.click();
      const llcOptions = await this.page.getByRole("option").all();
      await this.bankUtils.selectRandomOptionFromList(this.page, llcOptions);
    }
  }

  async selectRoleTitle(): Promise<void> {
    await this.roleTitleCombobox.click();
    await this.page.waitForTimeout(4000);
    const roleTitleOptions = await this.page.getByRole("option").all();
    await this.bankUtils.selectRandomOptionFromList(
      this.page,
      roleTitleOptions,
    );
  }

  async fillFEIN(fein?: string): Promise<void> {
    const uniqueId = Date.now() % 100;
    const timestamp = Date.now();
    const feinValue =
      fein ||
      `${uniqueId.toString().padStart(2, "0")}-${(timestamp % 10000000).toString().padStart(7, "0")}`;
    await this.feinInput.fill(feinValue);
    const currentValue = await this.feinInput.inputValue();
    if (!currentValue) {
      await this.feinInput.click();
      await this.feinInput.fill(feinValue);
    }
  }

  async fillAddress(Address1?: string): Promise<void> {
    await this.address1Input.fill(Address1 || "133 Macdougal St");
    await this.page.getByRole("option").first().click();
  }

  async fillPhoneNumber(phoneNumber: string = "(555) 123-4567"): Promise<void> {
    await this.phoneInput.fill(phoneNumber);
    const currentValue = await this.phoneInput.inputValue();
    if (!currentValue) {
      await this.phoneInput.fill(phoneNumber);
    }
  }

  async selectPayrollDate(): Promise<void> {
    const today = new Date();
    let targetDate = new Date(today);
    targetDate.setDate(today.getDate() + 3);
    while (true) {
      const dayOfWeek = targetDate.getDay();
      if (dayOfWeek >= 1 && dayOfWeek <= 4) {
        break;
      }
      targetDate.setDate(targetDate.getDate() + 1);
    }
    const month = (targetDate.getMonth() + 1).toString().padStart(2, "0");
    const day = targetDate.getDate().toString().padStart(2, "0");
    const year = targetDate.getFullYear().toString();

    const mmInput = this.page.getByPlaceholder("MM").last();
    await mmInput.fill(month);

    const ddInput = this.page.getByPlaceholder("DD").last();
    await ddInput.fill(day);

    const yyyyInput = this.page.getByPlaceholder("YYYY").last();
    await yyyyInput.fill(year);
  }

  async selectPayFrequency(payFrequency: string): Promise<void> {
    await this.payFrequencyCombobox.click();
    await this.page.getByRole("option", { name: payFrequency }).click();
  }

  async clickCheckNumberInput(checkNumber?: string): Promise<void> {
    await this.checkNumberInput.fill(checkNumber || "902598");
  }

  async checkCostCodes(): Promise<void> {
    const costCodesCheckbox = this.page.getByRole("checkbox", {
      name: "Do you want to use cost codes",
    });
    await costCodesCheckbox.check();
  }

  async selectCompany(companyName?: string) {
    const targetCompany =
      companyName || this.filledEntityName || FileUtils.loadCompanyName();
    await this.combobox.click();
    await this.page.getByText(targetCompany, { exact: true }).click();
  }

  async bankAccountStartButton(): Promise<void> {
    await this.linkBankAccountText.waitFor();
    await this.startButton.click();
  }

  async selectRandomBankOption(): Promise<void> {
    await this.bankUtils.selectRandomBankOption(
      this.page,
      this.bankCombobox,
      () => this.fillBankDetails(),
    );
  }

  async fillBankDetails(): Promise<void> {
    const bankData = this.dataGenerator.generateAgentData();
    await this.bankNameInput.fill(bankData.bankName);
    await this.routingNumberACHInput.fill(bankData.routingNumber);
    await this.routingNumberWireInput.fill(bankData.routingNumber);
  }

  async fillAccountNumbers(): Promise<void> {
    await this.accountNumberInput.fill("1234567890");
    await this.confirmAccountInput.fill("1234567890");
  }

  async selectAccountType(): Promise<void> {
    await this.accountTypeCombobox.click();
    const accountTypeOptions = await this.page.getByRole("option").all();
    await this.bankUtils.selectRandomOptionFromList(
      this.page,
      accountTypeOptions,
    );
  }

  async authorizeAndSave(): Promise<void> {
    await this.authorizeCheckbox.check();
  }

  async clickSaveButton(): Promise<void> {
    await this.saveButton.click();
  }

  async clickCompleteCompanyDetailsButton(): Promise<void> {
    await this.page.getByRole("button", { name: "Complete" }).click();
  }

  async configureSignaturesStartButton(): Promise<void> {
    await this.configureSignaturesText.waitFor();
    await this.signaturesStartButton.click();
  }

  async uploadSignature(): Promise<void> {
    await this.fileInput.setInputFiles(
      path.resolve("./artifacts/test_image.png"),
    );
    await this.page.waitForTimeout(7000);
  }

  async signaturePolicyOption(): Promise<void> {
    await this.page
      .getByRole("radio", { name: "Single" })
      .waitFor({ state: "visible" });
    await this.page
      .getByRole("radio", { name: "Double" })
      .waitFor({ state: "visible" });
  }

  async signatureVisible(): Promise<void> {
    await this.page
      .locator("span.minimal__image__root.--loaded.css-skazf8")
      .waitFor({ state: "visible" });
  }

  async signatureDefaultOption(): Promise<void> {
    await this.singleRadio.waitFor({ state: "visible" });
    const isChecked = await this.singleRadio.isChecked();
    if (!isChecked) {
      throw new Error("Single option is not selected by default");
    }
  }

  async setUpUnionsStartButton(): Promise<void> {
    await this.setupUnionsText.waitFor();
    await this.setupUnionsStartButton.click();
  }

  async checkUnionRadioLocator(): Promise<void> {
    await this.unionRadio.check();
  }

  async clickUnionCombobox(): Promise<boolean> {
    await this.unionCombobox.click();
    try {
      await this.actorsEquityOption.click();
      return true;
    } catch {
      return false;
    }
  }

  async clickAgreementTypeCombobox(): Promise<void> {
    await this.agreementTypeCombobox.click();
    await this.page.getByRole("option", { name: "Production" }).click();
  }

  async clickMusicalDramaticCombobox(): Promise<void> {
    await this.musicalDramaticCombobox.click();
    const musicalDramaticOptions = await this.page.getByRole("option").all();
    if (musicalDramaticOptions.length > 0) {
      await this.bankUtils.selectRandomOptionFromList(
        this.page,
        musicalDramaticOptions,
      );
    }
  }
  async fillAeaEmployerIdInput(id: string): Promise<void> {
    await this.aeaEmployerIdInput.fill(id);
  }

  async fillAeaProductionTitleInput(title: string): Promise<void> {
    await this.aeaProductionTitleInput.fill(title);
  }

  async fillAeaBusinessRepInput(rep: string): Promise<void> {
    await this.aeaBusinessRepInput.fill(rep);
  }

  async clickSendToGreenroomForReview(): Promise<void> {
    await this.sendToGreenroomButton.click();
  }

  async clickLogout(): Promise<void> {
    await this.accountButton.click();
    await this.logoutButton.click();
    await this.page.waitForURL(process.env.LOGIN_URL!);
  }

  async clickCompaniesLink(): Promise<void> {
    await this.companiesLink.click();
  }

  async searchCompanyByName(): Promise<void> {
    const targetCompanyName =
      this.filledEntityName || FileUtils.loadCompanyName();
    await this.searchCompanyInput.fill(targetCompanyName);
  }

  async clickCompanyLink(): Promise<void> {
    const targetCompanyName =
      this.filledEntityName || FileUtils.loadCompanyName();
    await this.page.getByRole("link", { name: targetCompanyName }).click();
  }

  async clickStartReview(): Promise<void> {
    await this.startReviewButton.click();
  }

  async clickApprove(): Promise<void> {
    await this.approveButton.scrollIntoViewIfNeeded();
    await this.approveButton.click();
  }

  async clickRequestChanges(): Promise<void> {
    await this.rejectButton.click();
  }

  async fillReviewNotes(notes: string): Promise<void> {
    await this.reviewNotesInput.scrollIntoViewIfNeeded();
    await this.reviewNotesInput.fill(notes);
  }

  async verifyCompanyRejectedStatus(): Promise<boolean> {
    try {
      await this.companyRejectedText.waitFor({ state: "visible" });
      return true;
    } catch {
      return false;
    }
  }

  async verifyCompanyChangesRequestedStatus(): Promise<boolean> {
    try {
      await this.companyChangesRequestedText.waitFor({ state: "visible" });
      await this.reviewProcessCompletedText.waitFor({ state: "visible" });
      return true;
    } catch {
      return false;
    }
  }

  async verifySubmissionNeedsAttentionStatus(): Promise<boolean> {
    try {
      await this.submissionNeedsAttentionText.waitFor({ state: "visible" });
      await this.resubmitForReviewButton.waitFor({ state: "visible" });
      return true;
    } catch {
      return false;
    }
  }

  async clickClear(): Promise<void> {
    await this.clearButton.click();
  }

  async loginAsSuperAdmin(): Promise<void> {
    const loginPage = new LoginPage(this.page);
    await loginPage.login("superadmin");
  }

  async loginAsCompanyAdmin(): Promise<void> {
    const loginPage = new LoginPage(this.page);
    await loginPage.login("admin");
  }

  async selectCompanyAndVerifyStatus(): Promise<boolean> {
    try {
      await this.companyStatusText.waitFor({ state: "visible" });
      return true;
    } catch {
      return false;
    }
  }
  async verifyCompanyApproved(): Promise<boolean> {
    try {
      await this.companyApprovedText.waitFor({ state: "visible" });
      await this.approvedStatusText.waitFor({ state: "visible" });
      return true;
    } catch {
      return false;
    }
  }

  async checkRequiredSectionsMessage(): Promise<boolean> {
    try {
      await this.requiredSectionsText.waitFor({ state: "visible" });
      return true;
    } catch {
      return false;
    }
  }

  async clickCustomizeYourChartofAccountsStartButton(): Promise<void> {
    await this.customizeYourChartofAccountsText.waitFor();
    await this.customizeYourChartofAccountsStartButton.click();
  }

  async clickDownloadCsv(): Promise<void> {
    await this.downloandCsv.click();
  }

  async checkNoUploadMyOwn(): Promise<void> {
    await this.noUploadMyOwn.check();
  }

  async uploadSetUpCostCodes(): Promise<void> {
    await this.fileInput.setInputFiles(
      path.resolve("./artifacts/Greenroom_Cost_Codes.csv"),
    );
    await this.page.waitForTimeout(5000);
  }

  async clickSetupCodes() {
    await this.setUpCodes.click();
  }

  async verifyCostCodeUploadSuccess(): Promise<void> {
    await this.page
      .getByText(/cost code.*uploaded/i)
      .waitFor({ state: "visible" });
  }

  async clickonboardPeopleStartButton(): Promise<void> {
    await this.onboardPeopleStartButton.click();
  }

  async clickOnboardPeopleSkipButton(): Promise<void> {
    await this.onboardPeopleSkipButton.click();
  }

  async clickInviteOtherPayrollAdminsSkipButton(): Promise<void> {
    await this.inviteOtherPayrollAdminsSkipButton.click();
    await this.page.waitForTimeout(5000);
  }

  async clickNotificationBell(): Promise<void> {
    await this.notificationBellIcon.click();
  }

  async clickAllTab(): Promise<void> {
    await this.allTab.click();
  }

  async clickUnreadTab(): Promise<void> {
    await this.unreadTab.click();
  }

  async scrollNotificationsList(): Promise<void> {
    await this.notificationsList.hover();
    await this.page.mouse.wheel(0, 300);
  }

  async hasUnreadIndicators(): Promise<boolean> {
    const unreadIndicators = this.page.locator(
      '[data-testid="unread-indicator"]',
    );
    return (await unreadIndicators.count()) > 0;
  }

  async hasNotificationStructure(): Promise<boolean> {
    const notifications = this.page.locator(
      '[data-testid="notification-item"]',
    );
    return (await notifications.count()) > 0;
  }

  getUnreadIndicator() {
    return this.page.locator('[data-testid="unread-indicator"]').first();
  }

  getNotificationUserIcon() {
    return this.page
      .locator('[data-testid="notification-item"]')
      .first()
      .locator('[data-testid="user-icon"]');
  }

  getNotificationMessage() {
    return this.page
      .locator('[data-testid="notification-item"]')
      .first()
      .locator('[data-testid="notification-message"]');
  }

  getNotificationTimestamp() {
    return this.page
      .locator('[data-testid="notification-item"]')
      .first()
      .locator('[data-testid="notification-timestamp"]');
  }

  async verifyCompleteCompanyDetailsStatus(): Promise<boolean> {
    try {
      const section = this.page
        .locator("text=Complete Company Details")
        .locator("..")
        .locator("..");
      await section
        .getByRole("button", { name: "View Form" })
        .waitFor({ state: "visible" });
      await section
        .getByText("Completed", { exact: true })
        .waitFor({ state: "visible" });
      return true;
    } catch {
      return false;
    }
  }

  async setConfigureTaxParametersStartButton(): Promise<void> {
    await this.configureTaxParametersText.waitFor();
    await this.configureTaxParametersStartButton.click();
  }

  async verifyBankAccountFields(): Promise<{
    accountNumber: string;
    confirmAccountNumber: string;
  }> {
    const accountNumber = await this.page
      .getByRole("textbox", { name: /^Account Number/ })
      .inputValue();
    const confirmAccountNumber = await this.page
      .getByRole("textbox", { name: /^Confirm Account Number/ })
      .inputValue();
    return { accountNumber, confirmAccountNumber };
  }

  async verifyLinkBankAccountStatus(): Promise<boolean> {
    try {
      const section = this.page
        .locator("text=Link Bank Account")
        .locator("..")
        .locator("..");
      await section
        .getByRole("button", { name: "View Form" })
        .waitFor({ state: "visible" });
      await section
        .getByText("Completed", { exact: true })
        .waitFor({ state: "visible" });
      return true;
    } catch {
      return false;
    }
  }

  async verifyConfigureSignaturesStatus(): Promise<boolean> {
    try {
      const section = this.page
        .locator("text=Configure Check Signatures")
        .locator("..")
        .locator("..");
      await section
        .getByRole("button", { name: "View Form" })
        .waitFor({ state: "visible" });
      await section
        .getByText("Completed", { exact: true })
        .waitFor({ state: "visible" });
      return true;
    } catch {
      return false;
    }
  }

  async verifySetupUnionsStatus(): Promise<boolean> {
    try {
      const section = this.page
        .locator("text=Set Up Unions")
        .locator("..")
        .locator("..");
      await section
        .getByRole("button", { name: "View Form" })
        .waitFor({ state: "visible" });
      await section
        .getByText("Completed", { exact: true })
        .waitFor({ state: "visible" });
      return true;
    } catch {
      return false;
    }
  }

  async fillTaxParameters(
    nyWithholdingId?: string,
    nyWithholdingTax?: string,
    nyMctmtAccount?: string,
  ): Promise<void> {
    await this.nyWithholdingIdInput.fill(nyWithholdingId || "558588958");
    await this.nyWithholdingTaxInput.fill(nyWithholdingTax || "558545565555");
    await this.nyMctmtAccountInput.fill(nyMctmtAccount || "452585554");
  }

  async selectTaxParameterRates(): Promise<void> {
    await this.nyMctmtZone1Combobox.click();
    const zone1Options = await this.page.getByRole("option").all();
    await this.bankUtils.selectRandomOptionFromList(this.page, zone1Options);

    await this.nyMctmtZone2Combobox.click();
    const zone2Options = await this.page.getByRole("option").all();
    await this.bankUtils.selectRandomOptionFromList(this.page, zone2Options);
  }

  async verifyConfigureTaxParametersStatus(): Promise<boolean> {
    try {
      const section = this.page
        .locator("text=Configure Tax Parameters")
        .locator("..")
        .locator("..");
      await section
        .getByRole("button", { name: "View Form" })
        .waitFor({ state: "visible" });
      await section
        .getByText("Completed", { exact: true })
        .waitFor({ state: "visible" });
      return true;
    } catch {
      return false;
    }
  }

  async verifyCustomizeChartOfAccountsStatus(): Promise<boolean> {
    try {
      const section = this.page
        .locator("text=Customize Your Chart of Accounts")
        .locator("..")
        .locator("..");
      await section
        .getByRole("button", { name: "View Form" })
        .waitFor({ state: "visible" });
      await section
        .getByText("Completed", { exact: true })
        .waitFor({ state: "visible" });
      return true;
    } catch {
      return false;
    }
  }

  async clickCloseIcon(): Promise<void> {
    try {
      await this.closeButton.click({ timeout: 5000 });
    } catch {
      const closeSelectors = [
        'svg[data-testid="CloseIcon"]',
        '[aria-label="close"]',
        'button[aria-label="Close"]',
        ".MuiIconButton-root svg",
        '[data-testid="close-button"]',
      ];

      for (const selector of closeSelectors) {
        try {
          await this.page.locator(selector).first().click({ timeout: 2000 });
          return;
        } catch {
          continue;
        }
      }
      await this.clickOutsidePanel();
    }
  }

  async clickOutsidePanel(): Promise<void> {
    await this.page.click("body", { position: { x: 50, y: 50 } });
  }

  async filingAuthorizationWorkflow(): Promise<void> {
    await this.filingAuthorizationstartButton.click();
    await this.manualCheckbox.check();
    await this.continueButton.click();
    await this.federalForm8655.click();
    await this.signAndSubmitButton.click();
    await this.nyTr579WtHeading.click();
    await this.signAndSubmitButton.click();
    await this.nyTr2000Heading.click();
    await this.signAndSubmitButton.click();
    await this.clickCloseIcon();
    await this.bankAuthorizationstartButton.click();
    await this.authorizeButton.click();
    await this.clickCloseIcon();
  }

  async clickRunPayroll(): Promise<void> {
    await this.runPayrollButton.click();
  }

  async clickInviteOtherPayrollAdminsStartButton(): Promise<void> {
    await this.inviteOtherPayrollAdminsStartButton.click();
  }

  async fillAdminName(name: string = 'Green Room'): Promise<void> {
    await this.nameInput.fill(name);
  }

  async fillAdminLastName(lastName: string = 'Admin'): Promise<void> {
    await this.lastNameInput.fill(lastName);
  }

  async fillAdminEmail(email: string = 'greenroomadmin@example.com'): Promise<void> {
    await this.emailinput.fill(email);
  }

  async clickSendInvitationButton(): Promise<void> {
    await this.sendInvitationButton.click();
  }

  async verifyInviteOtherPayrollAdmins(): Promise<boolean> {
    try {
      const section = this.page
        .locator("text=Invite Other Payroll Admins")
        .locator("..")
        .locator("..");
      await section
        .getByRole("button", { name: "Invite" })
        .waitFor({ state: "visible" });
      await section
        .getByText("Invited 1 out of 9", { exact: true })
        .waitFor({ state: "visible" });
      return true;
    } catch {
      return false;
    }
  }
}

export default DashboardPage;
