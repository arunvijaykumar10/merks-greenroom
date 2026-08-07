import { Page } from "@playwright/test";

export class SettingPage {
  constructor(private page: Page) { }

  settingstext() {
    return this.page.getByRole("heading", { name: "Settings", exact: true });
  }

  getGeneralTab() {
    return this.page.getByRole("tab", { name: "General" });
  }

  getUnionsTab() {
    return this.page.getByRole("tab", { name: "Unions" });
  }

  getUserManagementTab() {
    return this.page.getByRole("tab", { name: "User Management" });
  }

  getOnboardingDocumentsTab() {
    return this.page.getByRole("tab", { name: "Onboarding documents" });
  }

  getPayrollSetupTab() {
    return this.page.getByRole("tab", { name: "Payroll setup" });
  }

  getProductionNametext() {
    return this.page.locator("label").filter({ hasText: "Production Name *" });
  }

  getProductionTypeLabel() {
    return this.page.locator("label").filter({ hasText: "Production Type *" });
  }

  getFEINLabel() {
    return this.page.locator("label").filter({ hasText: "FEIN *" });
  }

  getPhoneNumberLabel() {
    return this.page.locator("label").filter({ hasText: "Phone Number *" });
  }

  getProductionStartDateLabel() {
    return this.page
      .locator("label")
      .filter({ hasText: "Production Start Date" });
  }

  getProductionEndDateLabel() {
    return this.page
      .locator("label")
      .filter({ hasText: "Production End Date" });
  }

  getDoYouWantToModifyTheText() {
    return this.page.getByText("Do you want to modify the address details?");
  }

  getActivateButton() {
    return this.page.getByText(/activate/i).first();
  }

  getDeactivateButton() {
    return this.page.getByText(/deactivate/i).first();
  }

  getYesRadio() {
    return this.page.getByRole("radio", { name: "Yes" });
  }

  getNoRadio() {
    return this.page.getByRole("radio", { name: "No" });
  }

  getWhyDoWeCollectHeading() {
    return this.page.getByRole("heading", { name: "Why do we collect this?" });
  }

  getIsUnionProjectText() {
    return this.page.getByText("Is this project a union");
  }

  getNoUnionProductionLabel() {
    return this.page
      .locator("label")
      .filter({ hasText: "No - is not a Union Production" });
  }

  getYesUnionProductionText() {
    return this.page.getByText("Yes - is a Union Production");
  }

  getAgreementTypeCombobox() {
    return this.page.getByRole("combobox", { name: "Agreement Type" });
  }

  getAEAEmployerIDTextbox() {
    return this.page.getByRole("textbox", { name: "AEA Employer ID" });
  }

  getAEAProductionTitleTextbox() {
    return this.page.getByRole("textbox", { name: "AEA Production Title" });
  }

  getInviteUserButton() {
    return this.page.getByRole("button", { name: "Invite User" });
  }

  getAllTab() {
    return this.page.getByRole("tab", { name: "All" });
  }

  getActiveTab() {
    return this.page.getByRole("tab", { name: /^Active/ });
  }

  getInactiveTab() {
    return this.page.getByRole("tab", { name: "Inactive" });
  }

  getSearchTextbox() {
    return this.page.getByRole("textbox", {
      name: "Search by name, email, or",
    });
  }

  getFilterButton() {
    return this.page.getByRole("button", { name: "Filter" });
  }

  getAddDocumentButton() {
    return this.page.getByRole("button", { name: "Add Document" });
  }

  getCancelButton() {
    return this.page.getByRole("button", { name: "Cancel" });
  }

  getW4Row() {
    return this.page.getByRole("row", { name: "W-4 (Employee's Withholding" });
  }

  getW9Row() {
    return this.page.getByRole("row", { name: "W-9 (Taxpayer Information" });
  }

  getPayFrequencyText() {
    return this.page.getByText("Pay Frequency");
  }

  getPayPeriodText() {
    return this.page.getByText("Pay Period");
  }

  getStartingCheckNumberText() {
    return this.page.getByText("Starting Check Number");
  }

  getProjectStartDateText() {
    return this.page.getByText("Project Start Date");
  }

  getChartOfAccountsHeading() {
    return this.page.getByRole("heading", { name: "Chart of Accounts" });
  }

  getCompanyCostCodesHeading() {
    return this.page.getByRole("heading", { name: "Company's Cost Codes" });
  }

  getDownloadButton() {
    return this.page.getByRole("button", { name: "Download" });
  }

  getSignaturesHeading() {
    return this.page.getByRole("heading", { name: "Signatures" });
  }

  getSelectUnionsText() {
    return this.page.getByText("Select Unions:");
  }

  getActorsEquityAssociationText() {
    return this.page.getByText("Actors' Equity Association");
  }

  getActorsEquityCheckbox() {
    return this.page.getByRole("checkbox", {
      name: "Actors' Equity Association",
    });
  }

  getMusicalOrDramaticText() {
    return this.page
      .locator("label")
      .filter({ hasText: "Musical or Dramatic" });
  }

  getAEABusinessRepresentativeText() {
    return this.page
      .locator("label")
      .filter({ hasText: "AEA Business Representative" });
  }

  getUpdateButton() {
    return this.page.getByRole("button", { name: "Update" });
  }

  getAccurateInformationFullText() {
    return this.page.getByText(
      "Accurate information is vital for timely and correct calculations, remittances, and reporting of workers pension and health benefits. Inaccuracies may lead to late fees or damages from the funds and could impact worker coverage.",
    );
  }

  getAlertCloseButton() {
    return this.page.getByRole("alert").getByRole("button");
  }

  getUserManagementHeading() {
    return this.page.getByRole("heading", { name: "User Management" });
  }

  getOnboardingDocumentsHeading() {
    return this.page.getByRole("heading", { name: "Onboarding Documents" });
  }

  getPayrollSetupHeading() {
    return this.page.getByRole("heading", { name: "Payroll Setup" });
  }

  getPayrollConfigurationText() {
    return this.page.getByText("Payroll Configuration");
  }

  getManageCompanyText() {
    return this.page.getByText(
      "Manage your company's cost codes and chart of accounts. You can use Greenroom's template or upload your own.",
    );
  }

  getDownloadCostCodesCurrentText() {
    return this.page.getByText(
      "Download the cost codes currently configured for your company.",
    );
  }

  getEditIcon() {
    return this.page
      .getByRole("heading", { name: "Signatures" })
      .locator("..")
      .getByRole("button");
  }

  getDialogHeader() {
    return this.page.getByText("Deactivate Company").first();
  }

  getDialogWarningMessage() {
    return this.page.getByText(
      "Are you sure you want to deactivate this company? This will disable access to all features except Reports and Settings.",
    );
  }

  getToastMessage() {
    return this.page.getByText("Company deactivated successfully");
  }

  getActivatedToastMessage() {
    return this.page.getByText("Company activated successfully");
  }

  getDashboardLink() {
    return this.page.getByRole("link", { name: "Dashboard" });
  }

  getPayeesLink() {
    return this.page.getByRole("link", { name: "Payees" });
  }

  getRunPayrollLink() {
    return this.page.getByRole("link", { name: "Run Payroll" });
  }

  getTaxesLink() {
    return this.page.getByRole("link", { name: "Taxes" });
  }

  getReportsLink() {
    return this.page.getByRole("link", { name: "Reports" });
  }

  getSettingsLink() {
    return this.page.getByRole("link", { name: "Settings" });
  }

  getCompanyDeactivatedText() {
    return this.page.getByText("Company deactivated successfully");
  }

  getCompanyActivatedText() {
    return this.page.getByText("Company activated successfully");
  }

  getDeactivateButtonByText() {
    return this.page.getByRole("button", { name: "Deactivate" });
  }

  getActivateText() {
    return this.page.getByText("Activate").first();
  }

  getDeactivateText() {
    return this.page.getByText("Deactivate").first();
  }

  getAddNewDocumentText() {
    return this.page.getByText("Add New Document");
  }

  getDocumentNameTextbox() {
    return this.page.getByRole("textbox", { name: "Document Name" });
  }

  async fillDocumentName(documentName: string) {
    await this.page
      .getByRole("textbox", { name: "Document Name" })
      .fill(documentName);
  }

  async fillRandomDocumentName() {
    const documents = [
      "Project_File_Alpha_2025",
      "Compliance_Report_Rev3",
      "Onboarding_Doc_Entry47",
      "Policy_Update_Draft_12",
      "Internal_Memo_UnitA",
      "Operations_Review_Q1",
      "Audit_Summary_Ref91",
      "Workflow_Guide_V2",
      "Team_Handbook_Section9",
      "Data_Insight_Report_78",
    ];
    const timestamp = Date.now();
    const index = timestamp % documents.length;
    const selectedDocument = `${documents[index]}_${timestamp}`;
    await this.fillDocumentName(selectedDocument);
    return selectedDocument;
  }

  getDocumentDescriptionTextbox() {
    return this.page.getByText(
      "Provide a clear, descriptive name for the document",
    );
  }

  getRequiredDocumentText() {
    return this.page.getByRole("checkbox", { name: "Required Document" });
  }

  getMarkasMandatoryText() {
    return this.page.getByText("Mark as mandatory for onboarding process");
  }

  getCreateButton() {
    return this.page.getByRole("button", { name: "Create" });
  }

  getDocumentCreatedSuccessMessage() {
    return this.page.getByText("Document created successfully");
  }

  getDocumentCheck() {
    return this.page.getByRole("checkbox", {
      name: "Required Document Mark as",
    });
  }

  createdDocumentByName(documentName: string) {
    return this.page.getByText(documentName);
  }

  async deleteDocumentByName(documentName: string) {
    const row = this.page.getByRole("row").filter({ hasText: documentName });
    await row.locator(".MuiButtonBase-root").last().click();
  }

  getDocumentDeletedSuccessMessage() {
    return this.page.getByText("Document deleted successfully");
  }

  getDocumentTypeCustom(documentName: string) {
    return this.page
      .getByRole("row")
      .filter({ hasText: documentName })
      .getByText("Custom");
  }

  getDeleteIconEnabled(documentName: string) {
    return this.page
      .getByRole("row")
      .filter({ hasText: documentName })
      .locator(".MuiButtonBase-root")
      .last();
  }

  getPayee() {
    return this.page.getByRole('link', { name: 'Payees' });
  }

  getLastRowElement() {
    return this.page.locator('tbody tr:last-child');
  }

  async getLastRowDocumentName() {
    const documentName = await this.getLastRowElement().locator('td:first-child').textContent();
    return documentName;
  }

  async clickDeleteIconLastRow() {
    const documentName = await this.getLastRowDocumentName();
    await this.getLastRowElement().locator('.MuiTableCell-alignRight .MuiButtonBase-root').click();
    return documentName;
  }

  getPhoneNumberField() {
    return this.page.getByRole("textbox", { name: "Phone Number" });
  }

  async getPhoneNumberValue() {
    return await this.getPhoneNumberField().inputValue();
  }

  async updatePhoneNumber(phoneNumber: string) {
    await this.getPhoneNumberField().clear();
    await this.getPhoneNumberField().fill(phoneNumber);
  }

  async clickUpdate() {
    await this.getUpdateButton().click();
  }

  async navigateToUnionsTab() {
    await this.getUnionsTab().click();
  }

  async selectNoUnionProduction() {
    await this.getNoRadio().click();
  }

  async isUnionFieldsVisible() {
    const selectUnions = this.getSelectUnionsText();
    const actorsEquity = this.getActorsEquityCheckbox();
    return {
      selectUnionsVisible: await selectUnions.isVisible(),
      actorsEquityVisible: await actorsEquity.isVisible()
    };
  }

  async navigateToUserManagementTab() {
    await this.getUserManagementTab().click();
  }

  async clickInviteUser() {
    await this.getInviteUserButton().click();
  }

  getEmailField() {
    return this.page.getByRole("textbox", { name: "Email" });
  }

  getFirstNameField() {
    return this.page.getByRole("textbox", { name: "First Name" });
  }

  getLastNameField() {
    return this.page.getByRole("textbox", { name: "Last Name" });
  }

  getRoleDropdown() {
    return this.page.getByRole("combobox", { name: "Role" });
  }

  getSendInviteButton() {
    return this.page.getByRole("button", { name: /invite|send/i });
  }

  async fillInviteForm(firstName: string, lastName: string, email: string, role: string) {
    await this.getFirstNameField().fill(firstName);
    await this.getLastNameField().fill(lastName);
    await this.getEmailField().fill(email);
    await this.getRoleDropdown().click();
    await this.page.waitForTimeout(1000);
    // Select first available role option
    await this.page.locator('[role="option"]').first().click();
  }

  async clickSendInvite() {
    await this.getSendInviteButton().click();
  }

  getInvitationSuccessMessage() {
    return this.page.locator('[role="alert"], .MuiAlert-message').first();
  }

  getUserInList(email: string) {
    return this.page.getByText(email);
  }

  getUserStatusPending(email: string) {
    return this.page.locator(`tr:has-text("${email}") td:has-text("Pending")`);
  }

  async clickAllTab() {
    await this.getAllTab().click();
  }

  async clickActiveTab() {
    await this.getActiveTab().click();
  }

  async clickInactiveTab() {
    await this.getInactiveTab().click();
  }

  getUserTableRows() {
    return this.page.locator('tbody tr');
  }

  async getUserCount() {
    return await this.getUserTableRows().count();
  }

  async getTabCount(tabName: string) {
    const tabText = await this.page.getByRole('tab', { name: new RegExp(tabName, 'i') }).textContent();
    const match = tabText?.match(/\d+/);
    return match ? Number.parseInt(match[0]) : 0;
  }

  async navigateToPayrollSetupTab() {
    await this.getPayrollSetupTab().click();
  }

  async clickDownloadButton() {
    await this.getDownloadButton().click();
  }

  async waitForDownload() {
    // Wait for download to start
    const downloadPromise = this.page.waitForEvent('download');
    await this.clickDownloadButton();
    const download = await downloadPromise;
    return download;
  }

  getPrimarySignaturePlaceholder() {
    return this.page.locator('[data-testid="primary-signature"], .primary-signature, :has-text("Primary Signature")');
  }

  getSecondarySignaturePlaceholder() {
    return this.page.locator('[data-testid="secondary-signature"], .secondary-signature, :has-text("Secondary Signature")');
  }

  async checkReadOnlyMode() {
    const updateButton = this.getUpdateButton();
    const inviteButton = this.getInviteUserButton();
    const addDocButton = this.getAddDocumentButton();
    
    return {
      updateDisabled: await updateButton.isDisabled(),
      inviteDisabled: await inviteButton.isDisabled(),
      addDocDisabled: await addDocButton.isDisabled()
    };
  }

  async isPhoneFieldReadOnly() {
    return await this.getPhoneNumberField().isDisabled();
  }
}
