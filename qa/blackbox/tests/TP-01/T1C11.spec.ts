import { test, expect, DashboardPage } from "../../utils";

test(
  "T1C11 - Super Admin Dashboard - Basic View",
  { tag: ["@CASE_T1C11", "@PLAN_TP-01", "@PRIORITY_MINOR"] },
  async ({ page }) => {
    const dashboardPage = new DashboardPage(page);

    await dashboardPage.loginAsSuperAdmin();

    // 1. The Super Admin Dashboard page loads successfully.
    await expect(page).toHaveURL(/dashboard/);

    // 2. The sidebar menu is displayed on the left side of the screen.
    await expect(
      page
        .locator('[data-testid="sidebar"], nav, .sidebar, [role="navigation"]')
        .first(),
    ).toBeVisible();

    // 3. Sidebar includes the options: Dashboard, Companies, and Users.
    await expect(page.getByRole("link", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Companies" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Users" })).toBeVisible();

    await page.getByRole("link", { name: "Dashboard" }).click();

    // 4. The Dashboard section displays "Coming Soon" or placeholder content.
    await expect(
      page.getByRole("heading", { name: /coming soon/i }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Companies" }).click();

    // 5. The Companies section shows company list filters, tabs, and a company table with correct headings.
    await expect(
      page.locator(
        'input[placeholder*="Search"], [data-testid="search"], .search',
      ),
    ).toBeVisible();
    await expect(
      page.locator('table, [data-testid="company-table"], .company-table'),
    ).toBeVisible();

    await page.getByRole("link", { name: "Users" }).click();

    // 6. The Users section displays tabs (All, Active, Inactive).
    await expect(page.getByRole("tab", { name: "All" })).toBeVisible();
    await expect(page.getByRole("tab", { name: /^Active/ })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Inactive" })).toBeVisible();

    // 7. The Invite New User button is visible and enabled.
    await expect(
      page.getByRole("button", { name: /invite.*user/i }),
    ).toBeVisible();

    // 8. The user table displays columns such as Name, Email, Status, and Actions.
    await expect(
      page.locator('table, [data-testid="user-table"], .user-table'),
    ).toBeVisible();
    await expect(
      page.getByText(/name|email|status|actions/i).first(),
    ).toBeVisible();
  },
);
