import { test, LoginPage, SuperAdminPage, expect } from "../../utils";
import testData from "../../utils/testData.json";

test.describe("Super Admin - Search functionality", () => {
    test(
        "Super Admin - Search functionality",
        { tag: ["@CASE_T9C3", "@PLAN_TP-08", "@PRIORITY_BLOCKER"] },
        async ({ page }) => {
            const loginPage = new LoginPage(page);
            const navigationSupport = await loginPage.login("superadmin");
            await navigationSupport.navigateToDashboardPage(page);
            const superAdminPage = new SuperAdminPage(page);
            await superAdminPage.navigateToCompaniesPage();
            // 4. Ensure the searched Company Name only displayed on the Companies table.
            await superAdminPage.searchInput.fill(testData.companyName);
            await superAdminPage.page.waitForTimeout(2000);
            const isVisible = await superAdminPage.isCompanyVisible();
            expect(isVisible).toBe(true);
        },
    );
});