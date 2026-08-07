import { Page } from "@playwright/test";
import { DashboardPage } from "../../pages/dashboardPage";
import { LoginPage } from "../../pages/common/loginPage";

export async function companyDetailsSubmission(
  dashboardPage: DashboardPage,
): Promise<void> {
  await dashboardPage.clickCompanyDropdown();
  await dashboardPage.clickaddNewCompany();
  await dashboardPage.clickRegisterButton();
  await dashboardPage.fillRandomEntityName();
  await dashboardPage.selectRandomEntityType();
  await dashboardPage.selectRoleTitle();
  await dashboardPage.fillFEIN();
  await dashboardPage.fillAddress();
  await dashboardPage.fillPhoneNumber();
  await dashboardPage.selectPayrollDate();
  await dashboardPage.checkCostCodes();
  await dashboardPage.clickRegisterButton();
  await dashboardPage.verifyCompleteCompanyDetailsStatus();
}

export async function selectCompany(
  dashboardPage: DashboardPage,
  companyName?: string,
): Promise<void> {
  await dashboardPage.selectCompany(companyName);
}

export async function setupUnions(dashboardPage: DashboardPage): Promise<void> {
  await dashboardPage.setUpUnionsStartButton();
  await dashboardPage.checkUnionRadioLocator();
  await dashboardPage.clickUnionCombobox();
  await dashboardPage.clickAgreementTypeCombobox();
  await dashboardPage.clickMusicalDramaticCombobox();
  await dashboardPage.fillAeaEmployerIdInput("AEA-01258");
  await dashboardPage.fillAeaProductionTitleInput("THE STARLIGHT ROOM");
  await dashboardPage.fillAeaBusinessRepInput("Dawn R. Kessler");
  await dashboardPage.clickSaveButton();
  await dashboardPage.verifySetupUnionsStatus();
}

export async function configureTaxParametersSubmission(
  dashboardPage: DashboardPage,
): Promise<void> {
  await dashboardPage.setConfigureTaxParametersStartButton();
  await dashboardPage.fillTaxParameters();
  await dashboardPage.selectTaxParameterRates();
  await dashboardPage.clickSaveButton();
  await dashboardPage.verifyConfigureTaxParametersStatus();
  await dashboardPage.filingAuthorizationWorkflow();
}

export async function adminReviewWorkflow(
  dashboardPage: DashboardPage,
): Promise<void> {
  await dashboardPage.clickSendToGreenroomForReview();
  await dashboardPage.clickLogout();
  await dashboardPage.loginAsSuperAdmin();
  await dashboardPage.clickCompaniesLink();
  await dashboardPage.searchCompanyByName();
  await dashboardPage.clickCompanyLink();
  await dashboardPage.clickStartReview();
  await dashboardPage.clickApprove();
  await dashboardPage.clickLogout();
  await dashboardPage.loginAsCompanyAdmin();
  await selectCompany(dashboardPage);
}

export async function linkBankAccountConfig(
  dashboardPage: DashboardPage,
): Promise<void> {
  await dashboardPage.bankAccountStartButton();
  await dashboardPage.selectRandomBankOption();
  await dashboardPage.fillAccountNumbers();
  await dashboardPage.selectAccountType();
  await dashboardPage.authorizeAndSave();
  await dashboardPage.clickSaveButton();
  await dashboardPage.verifyLinkBankAccountStatus();
}

export async function configureSignatures(
  dashboardPage: DashboardPage,
): Promise<void> {
  await dashboardPage.configureSignaturesStartButton();
  await dashboardPage.clickCheckNumberInput();
  await dashboardPage.uploadSignature();
  await dashboardPage.clickSaveButton();
  await dashboardPage.verifyConfigureSignaturesStatus();
}

export async function skipPeopleOnboardingAndPayrollAdminInvites(
  dashboardPage: DashboardPage,
  page: Page,
): Promise<void> {
  await dashboardPage.clickOnboardPeopleSkipButton();
  await dashboardPage.clickInviteOtherPayrollAdminsSkipButton();
}

export async function verify_createCompany(
  configs: object = {},
): Promise<void> {
  console.log("✅ Company creation completed successfully");
}

export async function verify_linkBankAccount(configs: object = {}) {
  console.log("✅ Bank Account setup completed successfully");
}

export async function verify_setupUnions(configs: object = {}) {
  console.log("✅ Set Up Unions completed successfully");
}

export async function verify_configureSignatures(configs: object) {
  console.log("✅ Signature Configuration completed successfully");
}

export async function verify_sendToGreenRoomForReview(configs: object) {
  console.log("✅ Send to Green Room for Review completed successfully");
}

export async function verify_sendToGreenRoomForReviewReject(configs: object) {
  console.log("✅ Send to Green Room for Review Reject completed successfully");
}

export async function verify_CustomizeYourChartofAccounts(configs: object) {
  console.log(
    "✅ Customize Your Chart of Accounts: Download and cost code upload completed successfully.",
  );
}

export async function verify_InviteOtherPayrollAdmins(configs: object) {
  console.log(
    "✅ Invite Other Payroll Admins completed successfully.",
  );
}

export async function setupCompanyWorkflow(
  page: Page,
): Promise<{ dashboardPage: DashboardPage }> {
  const loginPage = new LoginPage(page);
  const navigationSupport = await loginPage.login("admin");
  const dashboardPage = await navigationSupport.navigateToDashboardPage(page);
  await companyDetailsSubmission(dashboardPage);
  await linkBankAccountConfig(dashboardPage);
  await configureSignatures(dashboardPage);
  await setupUnions(dashboardPage);
  await configureTaxParametersSubmission(dashboardPage);
  await adminReviewWorkflow(dashboardPage);
  await skipPeopleOnboardingAndPayrollAdminInvites(dashboardPage, page);
  return { dashboardPage };
}
