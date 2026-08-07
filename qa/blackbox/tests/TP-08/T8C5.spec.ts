import { test, expect } from "../../utils";
import {
  navigateToOnboardingDocuments,
  navigateToPayeeEntry,
} from "../spec_utils/settingsUtils";

test.describe(" Onboarding documents - Delete a document ", () => {
  test(
    " Onboarding documents - Delete a document",
    { tag: ["@CASE_T8C5", "@PLAN_TP-08", "@PRIORITY_BLOCKER"] },
    async ({ page }) => {
      const settingPage = await navigateToOnboardingDocuments(page);
      await settingPage.clickDeleteIconLastRow();
      const lastRowDocumentName = await settingPage.getLastRowDocumentName();
      console.log(`Deleting document: ${lastRowDocumentName}`);
      // 5. Ensure the success message "Document deleted successfully" is displayed.
      await expect(
        settingPage.getDocumentDeletedSuccessMessage(),
      ).toBeVisible();
      // 5.Ensure that the deleted document name is no longer visible on the Onboarding Documents page.
      if (lastRowDocumentName) {
        await expect(page.getByText(lastRowDocumentName)).not.toBeVisible();
      }
      const payeePage = await navigateToPayeeEntry(settingPage, page);
      // 8. Ensure the deleted document name and its Onboarding Document record are not displayed.
      if (lastRowDocumentName) {
        await expect(page.getByText(lastRowDocumentName)).not.toBeVisible();
      }
    },
  );
});
