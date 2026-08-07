import { Page } from "@playwright/test";
import { DashboardPage } from "../pages/dashboardPage";

export class NavigationSupport {
  private page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async navigateTo(url: string): Promise<void> {
    await this.page.goto(url);
  }

  async goBack(): Promise<void> {
    await this.page.goBack();
  }

  async goForward(): Promise<void> {
    await this.page.goForward();
  }

  async reload(): Promise<void> {
    await this.page.reload();
  }

  async getCurrentUrl(): Promise<string> {
    return this.page.url();
  }

  async waitForNavigation(): Promise<void> {
    await this.page.waitForLoadState("networkidle");
  }

  async navigateToDashboardPage(page: Page): Promise<DashboardPage> {
    return new DashboardPage(page);
  }
}
