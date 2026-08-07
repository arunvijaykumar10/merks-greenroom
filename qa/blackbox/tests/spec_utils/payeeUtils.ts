import { Page, expect } from "@playwright/test";
import { PayeePage } from "../../pages/payeesPage";
import { LoginPage } from "../../pages/common/loginPage";
import { selectCompany, setupCompanyWorkflow } from "./dashboardUtils";
import { payee_onboarding_data } from "./mockdata";

export async function setupPayeeWorkflow(
  page: Page,
): Promise<{ payeePage: PayeePage }> {
  const loginPage = new LoginPage(page);
  const navigationSupport = await loginPage.login("admin");
  const dashboardPage = await navigationSupport.navigateToDashboardPage(page);
  await selectCompany(dashboardPage);
  const payeePage = new PayeePage(page);
  return { payeePage };
}

async function basicInformation(payeePage: PayeePage) {
  await payeePage.fillEmployeeDetails();
  await payeePage.selectDateOfBirth();
  await payeePage.fillGenderAndPhone();
  await payeePage.fillSSN();
  await payeePage.fillAddress();
  await payeePage.selectWorkLocation();
  await payeePage.selectEmploymentStartDate();
  await payeePage.navigateToNextStep();
}

async function vendorBasicInformation(payeePage: PayeePage) {
  await payeePage.fillEmployeeDetails();
  await payeePage.selectDateOfBirth();
  await payeePage.fillGenderAndPhone();
  await payeePage.fillVendorSSN();
  await payeePage.fillAddress();
  await payeePage.selectWorkLocation();
  await payeePage.selectEmploymentStartDate();
  await payeePage.navigateToNextStep();
}

async function contractorBasicInformation(payeePage: PayeePage) {
  await payeePage.fillEmployeeDetails();
  await payeePage.selectDateOfBirth();
  await payeePage.fillGenderAndPhone();
  await payeePage.fillContractorSSN();
  await payeePage.fillAddress();
  await payeePage.selectWorkLocation();
  await payeePage.selectEmploymentStartDate();
  await payeePage.navigateToNextStep();
}

async function workCompensation(payeePage: PayeePage) {
  await payeePage.selectUnion();
  await payeePage.selectActorsEquity();
  await payeePage.selectJobTitle();
  await payeePage.fillRoleName();
  await payeePage.save();
  await payeePage.enable401k();
  await payeePage.setContributionPercentage();
  await payeePage.saveFirst();
  await payeePage.selectEarningCode();
  await payeePage.selectCostCode();
  await payeePage.addFirstIncrement();
  await payeePage.addSecondIncrement();
  await payeePage.addAllowancesButton();
  await payeePage.selectAllowanceCategory();
  await payeePage.fillAllowanceAmount();
  await payeePage.selectAllowanceFrequency();
  await payeePage.selectAllowanceCostCode();
  await payeePage.navigateToNextStep();
}

async function nonUnionWorkCompensation(payeePage: PayeePage) {
  await payeePage.selectTBDJobTitle();
  await payeePage.fillRoleName();
  await payeePage.selectDepartment();
  await payeePage.save();
  await payeePage.addPaymentRate();
  await payeePage.addAllowanceIncrement();
  await payeePage.addAllowancesButton();
  await payeePage.selectAllowanceCategory();
  await payeePage.fillAllowanceAmount();
  await payeePage.selectAllowanceFrequency();
  await payeePage.selectAllowanceCostCode();
  await payeePage.navigateToNextStep();
}

async function agentRepresenatives(payeePage: PayeePage) {
  await payeePage.clickAddAgent();
  await payeePage.fillAgentContactDetails();
  await payeePage.fillAgentAddress();
  await payeePage.fillAgentPersonalInfo();
  await payeePage.confirmAgent();
  await payeePage.fillAgentFees();
  await payeePage.navigateToNextStep();
  await payeePage.selectAgentTaxClassification();
  await payeePage.navigateToNextStep();
  await payeePage.selectAgentBank();
  await payeePage.fillAgentAccountHolder();
  await payeePage.selectAgentAccountType();
  await payeePage.fillAgentAccountNumber();
  await payeePage.navigateToNextStep();
  await payeePage.uploadAgentDocuments();
  await payeePage.finish();
}

async function managerRepresenatives(payeePage: PayeePage) {
  await payeePage.clickAddManager();
  await payeePage.fillManagerContactDetails();
  await payeePage.fillManagerAddress();
  await payeePage.fillManagerPersonalInfo();
  await payeePage.confirmManager();
  await payeePage.fillManagerFees();
  await payeePage.navigateToNextStep();
  await payeePage.selectManagerTaxClassification();
  await payeePage.selectLLCTaxClassification();
  await payeePage.navigateToNextStep();
  await payeePage.selectManagerBank();
  await payeePage.fillManagerAccountHolder();
  await payeePage.selectManagerAccountType();
  await payeePage.fillManagerAccountNumber();
  await payeePage.navigateToNextStep();
  await payeePage.uploadAgentDocuments();
  await payeePage.finish();
  await payeePage.navigateToNextStep();
}

async function taxInformation(payeePage: PayeePage) {
  await payeePage.fillDollarAmount();
  await payeePage.selectFilingStatus();
  await payeePage.navigateToNextStep();
}

async function paymentDetails(payeePage: PayeePage) {
  await payeePage.selectEmployeeBank();
  await payeePage.fillEmployeeAccountHolder();
  await payeePage.selectEmployeeAccountType();
  await payeePage.fillEmployeeAccountNumber();
  await payeePage.navigateToNextStep();
}

async function employeedocuments(payeePage: PayeePage) {
  await payeePage.uploadEmployeeDocuments();
  await payeePage.finish();
}

async function completePayeeOnboardingWithMockData(
  page: Page,
): Promise<{ payeePage: PayeePage }> {
  const { dashboardPage } = await setupCompanyWorkflow(page);
  await dashboardPage.clickonboardPeopleStartButton();
  const payeePage = new PayeePage(page);
  await payeePage.fillEmployeeDetailsWithData(
    payee_onboarding_data.employee.email,
    payee_onboarding_data.employee.first_name,
    payee_onboarding_data.employee.last_name,
  );
  await payeePage.selectDateOfBirth();
  await payeePage.genderCombobox.click();
  await payeePage.maleOption.click();
  await payeePage.fillPhoneWithData(payee_onboarding_data.employee.phone);
  await payeePage.fillSSNWithData(payee_onboarding_data.employee.ssn);
  await payeePage.fillAddress();
  await payeePage.selectWorkLocation();
  await payeePage.selectEmploymentStartDate();
  await payeePage.navigateToNextStep();
  await payeePage.selectUnion();
  await payeePage.selectUnionWithData(payee_onboarding_data.employee.union);
  await payeePage.selectJobTitleWithData(
    payee_onboarding_data.employee.job_title,
  );
  await payeePage.fillRoleNameWithData(
    payee_onboarding_data.employee.role_name,
  );
  await payeePage.save();
  await payeePage.enable401k();
  await payeePage.setContributionPercentageWithData(
    payee_onboarding_data.employee.k401_contribution,
  );
  await payeePage.saveFirst();
  await payeePage.selectEarningCode();
  await payeePage.selectCostCode();
  await expect(
    page
      .locator(`input[value*="${payee_onboarding_data.payment_rates.amount}"]`)
      .first(),
  ).toBeVisible();
  await expect(
    page.locator('[id="payment_rates.0.period-rhf-autocomplete"]'),
  ).toHaveValue(payee_onboarding_data.payment_rates.pay_frequency);
  await payeePage.addIncrementWithData(
    0,
    payee_onboarding_data.increments.first,
  );
  await expect(
    page
      .locator(
        `input[value*="${payee_onboarding_data.increments.first_amount}"]`,
      )
      .first(),
  ).toBeVisible();
  await payeePage.addIncrementWithData(
    1,
    payee_onboarding_data.increments.second,
  );
  await expect(
    page
      .locator(
        `input[value*="${payee_onboarding_data.increments.second_amount}"]`,
      )
      .first(),
  ).toBeVisible();
  await payeePage.addAllowancesButton();
  await payeePage.selectAllowanceCategory();
  await payeePage.fillAllowanceAmount();
  await payeePage.selectAllowanceFrequency();
  await payeePage.selectAllowanceCostCode();
  await payeePage.navigateToNextStep();
  await payeePage.clickAddAgent();
  await payeePage.fillAgentContactDetailsWithData(
    payee_onboarding_data.agent.email,
    payee_onboarding_data.agent.agency_name,
    payee_onboarding_data.agent.ein,
  );
  await payeePage.fillAgentAddress();
  await payeePage.fillAgentPersonalInfoWithData(
    payee_onboarding_data.agent.email,
    payee_onboarding_data.employee.first_name,
    payee_onboarding_data.employee.last_name,
  );
  await payeePage.confirmAgent();
  await payeePage.fillAgentFeesWithData(
    payee_onboarding_data.agent.rehearsal_fee_percentage,
    payee_onboarding_data.agent.performance_fee_percentage,
  );
  await payeePage.navigateToNextStep();
  await payeePage.selectAgentTaxClassification();
  await payeePage.navigateToNextStep();
  await payeePage.selectBankWithData(payee_onboarding_data.agent.bank);
  await payeePage.fillAccountHolderWithData(
    payee_onboarding_data.employee.first_name,
    payee_onboarding_data.employee.last_name,
  );
  await payeePage.selectAgentAccountType();
  await payeePage.fillAccountNumberWithData(
    payee_onboarding_data.agent.account_number,
  );
  await payeePage.navigateToNextStep();
  await payeePage.uploadAgentDocuments();
  await payeePage.finish();
  await payeePage.clickAddManager();
  await payeePage.fillManagerContactDetailsWithData(
    payee_onboarding_data.manager.email,
    payee_onboarding_data.manager.agency_name,
    payee_onboarding_data.manager.ein,
  );
  await payeePage.fillManagerAddress();
  await payeePage.fillManagerPersonalInfoWithData(
    payee_onboarding_data.manager.email,
    payee_onboarding_data.employee.first_name,
    payee_onboarding_data.employee.last_name,
  );
  await payeePage.confirmManager();
  await payeePage.fillManagerFeesWithData(
    payee_onboarding_data.manager.rehearsal_fee_percentage,
    payee_onboarding_data.manager.performance_fee_percentage,
  );
  await payeePage.navigateToNextStep();
  await payeePage.selectManagerTaxClassification();
  await payeePage.selectLLCTaxClassification();
  await payeePage.navigateToNextStep();
  await payeePage.selectBankWithData(payee_onboarding_data.manager.bank);
  await payeePage.fillManagerAccountHolderWithData(
    payee_onboarding_data.employee.first_name,
    payee_onboarding_data.employee.last_name,
  );
  await payeePage.selectManagerAccountType();
  await payeePage.fillManagerAccountNumberWithData(
    payee_onboarding_data.manager.account_number,
  );
  await payeePage.navigateToNextStep();
  await payeePage.uploadAgentDocuments();
  await payeePage.finish();
  await payeePage.navigateToNextStep();
  await payeePage.fillDollarAmountWithData(
    payee_onboarding_data.employee.tax_dollar_amount,
  );
  await payeePage.selectFilingStatus();
  await payeePage.navigateToNextStep();
  await payeePage.selectEmployeeBankWithData(
    payee_onboarding_data.employee.bank,
  );
  await payeePage.fillEmployeeAccountHolderWithData(
    payee_onboarding_data.employee.first_name,
    payee_onboarding_data.employee.last_name,
  );
  await payeePage.selectEmployeeAccountTypeWithData(
    payee_onboarding_data.bank_payment.account_type,
  );
  await payeePage.fillEmployeeAccountNumberWithData(
    payee_onboarding_data.employee.account_number,
  );
  await payeePage.navigateToNextStep();
  await employeedocuments(payeePage);
  return { payeePage };
}

async function loanoutBasicDetails(payeePage: PayeePage) {
  await payeePage.fillLoanOutContactDetails();
  await payeePage.fillLoanOutAddress();
  await payeePage.fillLoanOutPersonalInfo();
  await payeePage.fillEmployeeDetails();
  await payeePage.fillLoanOutBirthDate();
  await payeePage.fillGenderAndPhone();
  await payeePage.fillSSN();
  await payeePage.loanOutBasicAddressInput();
  await payeePage.selectWorkLocation();
  await payeePage.selectEmploymentStartDate();
  await payeePage.navigateToNextStep();
}

function validateWorkflow(workflowType: string, configs?: object) {
  console.log(`✅ ${workflowType} Workflow completed successfully.`);
}

const validateAddNewEmployeePayeeWorkflow = (configs?: object) =>
  validateWorkflow(
    "Payee Onboarding > Union - New Employee with Agent and Manager",
    configs,
  );

const validateAddNewLoanoutEmployeeWorkflow = (configs?: object) =>
  validateWorkflow("Payee Onboarding > Union - New Loanout Payee", configs);

const validateAddNewVendorIndividualEmployeeFlow = (configs?: object) =>
  validateWorkflow(
    "Add New Payee - Vendor : Individual - New Employee",
    configs,
  );

const validateContractorIndividualNewEmployeeFlow = (configs?: object) =>
  validateWorkflow(
    "Payee Onboarding > Union - New Contractor : Individual type Payee",
    configs,
  );

const validateContractorEntityNewEmployeeFlow = (configs?: object) =>
  validateWorkflow(
    "Payee Onboarding > Union - New Contractor : Entity type Payee",
    configs,
  );

const validateVendorEntityNewEmployeeFlow = (configs?: object) =>
  validateWorkflow(
    "Payee Onboarding > Union - New Vendor : Entity type Payee",
    configs,
  );

const validateAddNewNonUnionEmployeePayeeWorkflow = (configs?: object) =>
  validateWorkflow(
    "Payee Onboarding > Non-Union - New Employee with Agent and Manager",
    configs,
  );

const validateAddNewNonUnionLoanoutEmployeeWorkflow = (configs?: object) =>
  validateWorkflow("Payee Onboarding > Non-Union - New Loanout Payee", configs);

export {
  basicInformation,
  vendorBasicInformation,
  contractorBasicInformation,
  workCompensation,
  nonUnionWorkCompensation,
  agentRepresenatives,
  managerRepresenatives,
  taxInformation,
  paymentDetails,
  employeedocuments,
  loanoutBasicDetails,
  validateAddNewEmployeePayeeWorkflow,
  validateAddNewVendorIndividualEmployeeFlow,
  validateAddNewLoanoutEmployeeWorkflow,
  validateContractorIndividualNewEmployeeFlow,
  validateContractorEntityNewEmployeeFlow,
  validateVendorEntityNewEmployeeFlow,
  validateAddNewNonUnionEmployeePayeeWorkflow,
  validateAddNewNonUnionLoanoutEmployeeWorkflow,
  completePayeeOnboardingWithMockData,
};
