import { test, expect, LoginPage } from "../../utils";

test("login test", async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.login("admin");
  await expect(page).toHaveURL(process.env.LOGIN_URL!);
});
