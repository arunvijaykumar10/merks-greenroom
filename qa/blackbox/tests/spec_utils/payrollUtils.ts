import { Page, expect } from "@playwright/test";
import { LoginPage } from "../../pages/common/loginPage";
import { PayrollPage } from "../../pages/payrollPage";
import { selectCompany } from "./dashboardUtils";
import { payee_onboarding_data } from "./mockdata";

export interface ExpectedValuesForPayrollCalculation {
  firstName: string;
  lastName: string;
  fullName: string;
  union: string;
  baseRateAmount: number;
  perPeriod: string;
  firstIncrementType: string;
  firstIncrementAmount: string;
  secondIncrementType: string;
  secondIncrementAmount: string;
  grossWages: string;
  aea401k: string;
  agentFee: string;
  agentFeeAmount: number;
  agentAgencyName: string;
  managerFee: string;
  managerFeeAmount: number;
  managerAgencyName: string;
  allowanceAmount: string;
  totalReimbAndAllowances: string;
  thirdPartyCount: number;
  aeaDues: string;
  aeaDuesAmount: number;
  aea401kAmount: number;
  grossWagesAmount: number;
  totalDeductions: string;
  totalDeductionsAmount: number;
  aeaPension: string;
  aeaPensionAmount: number;
  greenroomFee: string;
  greenroomFeeAmount: number;
  payeesCount: number;
  vendorGreenroomFee: string;
  vendorGreenroomFeeAmount: number;
  managerGreenroomFee: string;
  managerGreenroomFeeAmount: number;
  totalVendorFee: string;
  totalVendorGreenroomFee: string;
  totalTaxes: number;
  netPay: string;
  k401ContributionAmount: string;
  aeaHealth: string;
}

export type EarningCode = "Salary Rehearsal" | "Salary Performance";

export class EmployeeLoanoutPayrollCalculation {
  static readonly AEA_DUES_PERCENTAGE = 0.025;
  static calculatePayrollValues(
    earningCode: EarningCode = "Salary Rehearsal",
  ): ExpectedValuesForPayrollCalculation {
    const mockData = payee_onboarding_data;
    const isRehearsal = earningCode === "Salary Rehearsal";
    const firstName = mockData.employee.first_name;
    const lastName = mockData.employee.last_name;
    const fullName = `${firstName} ${lastName}`;
    const union = mockData.employee.union;
    const k401Contribution = mockData.employee.k401_contribution;
    const agentFeePercentage = isRehearsal
      ? mockData.agent.rehearsal_fee_percentage
      : mockData.agent.performance_fee_percentage;
    const agentAgencyName = mockData.agent.agency_name;
    const managerFeePercentage = isRehearsal
      ? mockData.manager.rehearsal_fee_percentage
      : mockData.manager.performance_fee_percentage;
    const managerAgencyName = mockData.manager.agency_name;
    const baseRateAmount = Number.parseFloat(mockData.payment_rates.amount);
    const perPeriod = mockData.payment_rates.pay_frequency;
    const firstIncrementType = mockData.increments.first;
    const firstIncrementAmountValue = mockData.increments.first_amount;
    const secondIncrementType = mockData.increments.second;
    const secondIncrementAmountValue = mockData.increments.second_amount;
    const totalIncrementsAmount =
      firstIncrementAmountValue + secondIncrementAmountValue;
    const grossWagesAmount = baseRateAmount + totalIncrementsAmount;
    const aea401kPercentage = Number.parseFloat(
      k401Contribution.replace("%", ""),
    );
    const aea401kAmount = grossWagesAmount * (aea401kPercentage / 100);
    const aeaDuesAmount = grossWagesAmount * this.AEA_DUES_PERCENTAGE;
    const agentFeePercentageNum = Number.parseFloat(
      agentFeePercentage.replace("%", ""),
    );
    const grossWagesMinusDeductions =
      grossWagesAmount - aea401kAmount - aeaDuesAmount;
    const agentFeeAmount =
      grossWagesMinusDeductions * (agentFeePercentageNum / 100);
    const managerFeePercentageNum = Number.parseFloat(
      managerFeePercentage.replace("%", ""),
    );
    const managerFeeAmount =
      grossWagesMinusDeductions * (managerFeePercentageNum / 100);
    const allowanceAmountValue = Number.parseFloat(
      mockData.employee.allowance_amount.replace("$", "").replace("/Week", ""),
    );
    const reimbursementAmount = 0;
    const totalReimbAndAllowancesAmount =
      allowanceAmountValue + reimbursementAmount;
    const thirdPartyCount =
      (mockData.agent ? 1 : 0) + (mockData.manager ? 1 : 0);

    const totalDeductionsAmount =
      Number.parseFloat(aea401kAmount.toFixed(2)) +
      Number.parseFloat(aeaDuesAmount.toFixed(2)) +
      Number.parseFloat(agentFeeAmount.toFixed(2)) +
      Number.parseFloat(managerFeeAmount.toFixed(2));
    const aeaPensionAmount = grossWagesAmount * 0.06;
    const greenroomFeeAmount = grossWagesAmount * 0.005;
    const vendorGreenroomFeeAmount =
      Number.parseFloat(agentFeeAmount.toFixed(2)) * 0.005;
    const managerGreenroomFeeAmount =
      Number.parseFloat(managerFeeAmount.toFixed(2)) * 0.005;
    const payeesCount = 1;

    const totalVendorFeeAmount = Number.parseFloat(
      (agentFeeAmount + managerFeeAmount).toFixed(2),
    );
    const totalVendorGreenroomFeeAmount = Number.parseFloat(
      (vendorGreenroomFeeAmount + managerGreenroomFeeAmount).toFixed(2),
    );

    const allowanceValue = Number.parseFloat(
      mockData.employee.allowance_amount.replace("$", "").replace("/Week", ""),
    );
    const taxesTotal = 341.74;
    const netPayAmount = Number.parseFloat(
      (
        grossWagesAmount +
        allowanceValue -
        totalDeductionsAmount -
        taxesTotal
      ).toFixed(2),
    );
    const k401ContributionAmount = baseRateAmount * (1 / 100);
    const aeaHealth = 175;

    console.log("=== Payroll Verification Amounts ===");
    console.log(`Earning Code: ${earningCode}`);
    console.log(`Base Rate Amount: $${baseRateAmount}`);
    console.log(`First Increment Amount: $${firstIncrementAmountValue}`);
    console.log(`Second Increment Amount: $${secondIncrementAmountValue}`);
    console.log(`Total Increments Amount: $${totalIncrementsAmount}`);
    console.log(`Gross Wages Amount: $${grossWagesAmount}`);
    console.log(
      `AEA 401k Amount (${aea401kPercentage}%): $${aea401kAmount.toFixed(2)}`,
    );
    console.log(
      `AEA Dues Amount (${this.AEA_DUES_PERCENTAGE * 100}%): $${aeaDuesAmount.toFixed(2)}`,
    );
    console.log(
      `Gross Wages Minus Deductions: $${grossWagesMinusDeductions.toFixed(2)}`,
    );
    console.log(
      `Agent Fee (${agentFeePercentageNum}%): $${agentFeeAmount.toFixed(2)}`,
    );
    console.log(
      `Manager Fee (${managerFeePercentageNum}%): $${managerFeeAmount.toFixed(2)}`,
    );
    console.log(`Allowance Amount: $${allowanceAmountValue}`);
    console.log(`Reimbursement Amount: $${reimbursementAmount}`);
    console.log(`Total Reimb & Allowances: $${totalReimbAndAllowancesAmount}`);
    console.log(`Total Deductions: $${totalDeductionsAmount.toFixed(2)}`);
    console.log(
      `AEA Pension (6% of gross wages): $${aeaPensionAmount.toFixed(2)}`,
    );
    console.log(
      `GreenRoom Fee (0.5% of gross): $${greenroomFeeAmount.toFixed(2)}`,
    );
    console.log(
      `Agent GreenRoom Fee (0.5% of agent fee): $${vendorGreenroomFeeAmount.toFixed(2)}`,
    );
    console.log(
      `Manager GreenRoom Fee (0.5% of manager fee): $${managerGreenroomFeeAmount.toFixed(2)}`,
    );
    console.log(`Payees Count: ${payeesCount}`);
    console.log(`Total Vendor Fee: $${totalVendorFeeAmount}`);
    console.log(
      `Total Vendor Greenroom Fee: $${totalVendorGreenroomFeeAmount}`,
    );
    console.log(`Net Pay $${netPayAmount}`);
    console.log(`401k Contribution $${k401ContributionAmount}`);
    console.log(`AEA Health $${aeaHealth}`);
    console.log("====================================");

    return {
      firstName,
      lastName,
      fullName,
      union,
      baseRateAmount,
      perPeriod,
      firstIncrementType,
      firstIncrementAmount: `$${firstIncrementAmountValue}`,
      secondIncrementType,
      secondIncrementAmount: `$${secondIncrementAmountValue}`,
      grossWages: `$${grossWagesAmount.toLocaleString()}`,
      aea401k: `$${aea401kAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      agentFee: `$${agentFeeAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      agentFeeAmount,
      agentAgencyName,
      managerFee: `$${managerFeeAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      managerFeeAmount,
      managerAgencyName,
      allowanceAmount: `$${allowanceAmountValue}`,
      totalReimbAndAllowances: `$${totalReimbAndAllowancesAmount}`,
      thirdPartyCount,
      aeaDues: `$${aeaDuesAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      aeaDuesAmount,
      aea401kAmount,
      grossWagesAmount,
      totalDeductions: `$${totalDeductionsAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      totalDeductionsAmount,
      aeaPension: `$${Number.parseFloat(aeaPensionAmount.toFixed(2))}`,
      aeaPensionAmount,
      greenroomFee: `$${Number.parseFloat(greenroomFeeAmount.toFixed(2))}`,
      greenroomFeeAmount,
      payeesCount,
      vendorGreenroomFee: `$${Number.parseFloat(vendorGreenroomFeeAmount.toFixed(2))}`,
      vendorGreenroomFeeAmount,
      managerGreenroomFee: `$${Number.parseFloat(managerGreenroomFeeAmount.toFixed(2))}`,
      managerGreenroomFeeAmount,
      totalVendorFee: `$${totalVendorFeeAmount}`,
      totalVendorGreenroomFee: `$${totalVendorGreenroomFeeAmount}`,
      totalTaxes: taxesTotal,
      netPay: `$${netPayAmount}`,
      k401ContributionAmount: `$${k401ContributionAmount.toFixed(2)}`,
      aeaHealth: `$${aeaHealth}`,
    };
  }
}

export async function timelinePayrollPage(page: Page): Promise<PayrollPage> {
  const loginPage = new LoginPage(page);
  const navigationSupport = await loginPage.login("admin");
  const dashboardPage = await navigationSupport.navigateToDashboardPage(page);
  await selectCompany(dashboardPage);
  await dashboardPage.clickRunPayroll();
  return new PayrollPage(page);
}

export async function verifyPayrollLabels(
  payrollPage: PayrollPage,
): Promise<void> {
  await expect(payrollPage.payrollTypeLabel).toBeVisible();
  await expect(payrollPage.payrollTypeLabel).toContainText("Type:");
  await expect(payrollPage.payrollTypeLabel).toContainText("Regular Payroll");
  await expect(payrollPage.payFrequencyLabel).toBeVisible();
  await expect(payrollPage.payFrequencyLabel).toContainText("Pay Frequency:");
  await expect(payrollPage.payFrequencyLabel).toContainText("Weekly");
  await expect(payrollPage.payPeriodLabel).toBeVisible();
  await expect(payrollPage.payPeriodLabel).toContainText("Pay Period:");
  await expect(payrollPage.checkDateLabel).toBeVisible();
  await expect(payrollPage.checkDateLabel).toContainText("Check Date:");
}
