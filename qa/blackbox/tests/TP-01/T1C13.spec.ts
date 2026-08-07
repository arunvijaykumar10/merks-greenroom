import { test, expect, DashboardPage, PayrollPage } from "../../utils";

test(
  "T1C13 - Payroll Page Navigation and Verification",
  { tag: ["@CASE_T1C13", "@PLAN_TP-01", "@PRIORITY_MINOR"] },
  async ({ page }) => {
    const dashboardPage = new DashboardPage(page);
    const payrollPage = new PayrollPage(page);

    await dashboardPage.loginAsCompanyAdmin();
    console.log(`After login, current URL: ${page.url()}`);

    // Select a company from the dropdown
    await dashboardPage.clickCompanyDropdown();
    await page.waitForTimeout(1000);
    const companyOptions = page.locator('[role="option"]');
    const optionCount = await companyOptions.count();
    console.log(`Found ${optionCount} company options`);
    if (optionCount > 0) {
      await companyOptions.first().click();
      await page.waitForTimeout(2000);
    }
    console.log(`After company selection, current URL: ${page.url()}`);

    await payrollPage.navigateToPayrollPage();
    console.log(`After payroll navigation, current URL: ${page.url()}`);

    // Check if we're on the right page
    console.log(`Final URL: ${page.url()}`);

    // The Payroll page loads successfully and displays the correct header
    await expect(payrollPage.getPayrollHeader()).toBeVisible();

    // The Run New Payroll section is visible and correctly labeled
    await expect(payrollPage.getRunNewPayrollSection()).toBeVisible();

    // The Run new Payroll button and date range dropdown are present and functional
    await expect(
      page.getByRole("button", { name: "Run new Payroll" }),
    ).toBeVisible();
    await expect(
      page
        .locator(
          '[data-testid="date-range-dropdown"], .date-range-dropdown, select, [role="combobox"]',
        )
        .first(),
    ).toBeVisible();

    // The tabs Payroll history, Pay settings, and Other Payroll Options are visible and clickable
    await expect(
      page.getByRole("tab", { name: "Payroll history" }),
    ).toBeVisible();
    await expect(page.getByRole("tab", { name: "Pay settings" })).toBeVisible();
    await expect(
      page.getByRole("tab", { name: "Other Payroll Options" }),
    ).toBeVisible();

    // Ensure that the Payroll history tab is selected by default
    await expect(
      page.getByRole("tab", { name: "Payroll history" }),
    ).toHaveAttribute("aria-selected", "true");

    // The Payroll history tab shows the payroll table with columns
    await expect(payrollPage.getPayrollTable()).toBeVisible();
    await expect(
      page
        .getByText(/ID|Check Date|People Paid|Total Taxes|Total|Status|Actions/)
        .first(),
    ).toBeVisible();

    // Click on the Pay settings tab
    await payrollPage.clickPaySettingsTab();

    // The Pay settings tab displays the message "No pay settings" when empty
    await expect(payrollPage.getNoPaySettingsMessage()).toBeVisible();

    // Click on the Other Payroll Options tab
    await payrollPage.clickOtherPayrollOptionsTab();

    // The Other Payroll Options tab loads correctly
    await expect(
      page.getByRole("tab", { name: "Other Payroll Options" }),
    ).toHaveAttribute("aria-selected", "true");

    // Verify the presence of the Payroll Corrections section
    await expect(payrollPage.getPayrollCorrectionsCard()).toBeVisible();

    // The Run Payroll Corrections button is visible and enabled for user interaction
    await expect(
      page.getByRole("button", { name: "Run Payroll Corrections" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Run Payroll Corrections" }),
    ).toBeEnabled();
  },
);
