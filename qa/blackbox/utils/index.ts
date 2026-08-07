// Central export file for all imports
export { test, expect, Page, Locator } from "@playwright/test";

// Page Objects
export { LoginPage } from "../pages/common/loginPage";
export { RegistrationPage } from "../pages/common/registrationPage";
export { ConfigureSignaturePage } from "../pages/configureSignaturePage";
export { LinkBankAccountPage } from "../pages/linkBankAccountPage";
export { DashboardPage } from "../pages/dashboardPage";
export { PayeePage } from "../pages/payeesPage";
export { OnboardingPage } from "../pages/onboardingPage";
export { CompanyFormPage } from "../pages/companyFormPage";
export { PayrollPage } from "../pages/payrollPage";
export { SuperAdminPage } from "../pages/superAdminPage";

// Support Classes
export { NavigationSupport } from "../support/navigationSupport";
export { BankUtils } from "../pages/page_utils/bankConfigeUtils";
export { DataGenerator } from "../tests/spec_utils/dataGenerator";

// FileUtils class
import * as fs from "node:fs";
import * as path from "node:path";

export class FileUtils {
  static saveCompanyName(companyName: string): void {
    const testDataPath = path.resolve("./utils/testData.json");
    const testData = { companyName };
    fs.writeFileSync(testDataPath, JSON.stringify(testData, null, 2));
  }

  static loadCompanyName(): string {
    const testDataPath = path.resolve("./utils/testData.json");
    if (fs.existsSync(testDataPath)) {
      const testData = JSON.parse(fs.readFileSync(testDataPath, "utf8"));
      return testData.companyName || "";
    }
    return "";
  }
}
