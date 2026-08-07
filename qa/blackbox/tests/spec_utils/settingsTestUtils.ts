import { Page, expect } from "@playwright/test";
import { LoginPage } from "../../pages/common/loginPage";
import { NavigationSupport } from "../../support/navigationSupport";
import { SettingPage } from "../../pages/settingPage";

export async function setupSettingsTest(page: Page): Promise<SettingPage> {
  const loginPage = new LoginPage(page);
  await loginPage.navigateToLogin();
  await loginPage.fillCredentials(process.env.TEST_USERNAME!, process.env.TEST_PASSWORD!);
  await loginPage.clickSignIn();
  
  const navigationSupport = new NavigationSupport(page);
  const dashboardPage = await navigationSupport.navigateToDashboardPage(page);
  
  // Select first available company if combobox exists
  await page.waitForTimeout(1000);
  const comboboxVisible = await dashboardPage.combobox.isVisible().catch(() => false);
  if (comboboxVisible) {
    await dashboardPage.combobox.click();
    await page.waitForTimeout(500);
    const optionExists = await page.locator('li[role="option"]').first().isVisible().catch(() => false);
    if (optionExists) {
      await page.locator('li[role="option"]').first().click();
    }
  }
  
  // Navigate to Settings
  await page.waitForTimeout(2000);
  await expect(page.getByRole("link", { name: "Settings" })).toBeVisible({ timeout: 10000 });
  await page.getByRole("link", { name: "Settings" }).click();
  
  return new SettingPage(page);
}