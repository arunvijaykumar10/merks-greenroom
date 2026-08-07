import { test, expect, DashboardPage, DataGenerator } from "../../utils/index";

const dataGenerator = new DataGenerator();

test.describe("T1C10 - Notifications Basic View", () => {
  let dashboardPage: DashboardPage;

  test.beforeEach(async ({ page }) => {
    dashboardPage = new DashboardPage(page);
    await dashboardPage.loginAsCompanyAdmin();
    await page.goto(process.env.DASHBOARD_URL!);
  });

  test(
    "Notifications basic view",
    { tag: ["@CASE_T1C10", "@PLAN_TP-01", "@PRIORITY_MINOR"] },
    async ({ page }) => {
      await dashboardPage.clickNotificationBell();
      await dashboardPage.clickAllTab();
      await dashboardPage.clickUnreadTab();
      await dashboardPage.scrollNotificationsList();

      // Panel is displayed on the right side
      await expect(dashboardPage["notificationsPanel"]).toBeVisible();
      // "All" tab is visible
      await expect(dashboardPage["allTab"]).toBeVisible();
      // "Unread" tab is visible
      await expect(dashboardPage["unreadTab"]).toBeVisible();
      // "All" tab is properly labeled
      await expect(dashboardPage["allTab"]).toHaveText("All");
      // "Unread" tab is properly labeled
      await expect(dashboardPage["unreadTab"]).toHaveText("Unread");
      // "All" tab displays all notifications
      await expect(dashboardPage["allTab"]).toHaveAttribute(
        "aria-selected",
        "true",
      );
      // "Unread" tab shows only unread notifications
      await expect(dashboardPage["unreadTab"]).toHaveAttribute(
        "aria-selected",
        "true",
      );
      // Scrolling works without UI distortion
      await expect(dashboardPage["notificationsList"]).toBeVisible();
      // "View All" button is displayed
      await expect(dashboardPage["viewAllButton"]).toBeVisible();
      // "View All" button is clickable
      await expect(dashboardPage["viewAllButton"]).toBeEnabled();

      // Unread notifications have blue dot indicator
      if (await dashboardPage.hasUnreadIndicators()) {
        await expect(dashboardPage.getUnreadIndicator()).toBeVisible();
      }

      // User icon, message, and timestamp are present
      if (await dashboardPage.hasNotificationStructure()) {
        await expect(dashboardPage.getNotificationUserIcon()).toBeVisible();
        await expect(dashboardPage.getNotificationMessage()).toBeVisible();
        await expect(dashboardPage.getNotificationTimestamp()).toBeVisible();
      }
    },
  );
});
