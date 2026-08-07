import { test, LoginPage, SuperAdminPage, expect} from "../../utils";

test.describe("Super Admin - Invite Admin / Adding admin", () => {
  test(
    "Super Admin - Invite Admin / Adding admin",
    { tag: ["@CASE_T9C6", "@PLAN_TP-08", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      const navigationSupport = await loginPage.login("superadmin");
      await navigationSupport.navigateToDashboardPage(page);
      const superAdminPage = new SuperAdminPage(page);
      await superAdminPage.navigateToUsersPage();
      await superAdminPage.inviteNewUser();
      // 5. Ensure the side panel closed and the newly added / invited user gets added in the Users List table and the status should be in 'Active' state.
      const isActive = await superAdminPage.isUserActive('Green Room Admin');
      expect(isActive).toBe(true);
    },
  );
});