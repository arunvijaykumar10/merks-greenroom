import { test, expect, SuperAdminPage } from "../../utils";

test(
  "T1C12 - Super Admin Company Review",
  { tag: ["@CASE_T1C12", "@PLAN_TP-01", "@PRIORITY_MINOR"] },
  async ({ page }) => {
    const superAdminPage = new SuperAdminPage(page);

    await superAdminPage.loginAsSuperAdmin();
    await superAdminPage.navigateToCompaniesPage();

    // The Companies page loads and is accessible
    await expect(page).toHaveURL(/companies/);

    // The All tab is visible and can be selected
    await expect(page.getByRole("tab", { name: "All" })).toBeVisible();
    await superAdminPage.clickCompaniesAllTab();

    // The chosen company row is selectable and opens its detail view
    await superAdminPage.selectFirstAvailableCompany();
    await expect(page).toHaveURL(/companies\/\d+/);

    // The Start Review button is visible and clickable
    await expect(
      page.getByRole("button", { name: "Start Review" }),
    ).toBeVisible();
    await superAdminPage.clickStartReviewButton();

    // The Review Decision section appears and includes: Review Notes input, Request Changes button, and Approve button
    await expect(
      page.getByRole("textbox", { name: /review notes/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /request changes/i }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Approve" })).toBeVisible();
  },
);
