import { Page } from "@playwright/test";
import { LoginPage, PayeePage } from "../../utils";
import { SettingPage } from "../../pages/settingPage";

export async function navigateToOnboardingDocuments(page: Page) {
    const loginPage = new LoginPage(page);
    const navigationSupport = await loginPage.login("admin");
    const dashboardPage = await navigationSupport.navigateToDashboardPage(page);
    // Select first available company
    await dashboardPage.combobox.click();
    await page.locator('li[role="option"]').first().click();
    await page.getByRole("link", { name: "Settings" }).click();
    const settingPage = new SettingPage(page);
    await settingPage.getOnboardingDocumentsTab().click();
    return settingPage;
}

export function getAddDocumentFormElements(settingPage: SettingPage) {
    return {
        addNewDocumentText: settingPage.getAddNewDocumentText(),
        documentNameTextbox: settingPage.getDocumentNameTextbox()
    };
}

export function getDocumentFormFields(settingPage: SettingPage) {
    return {
        documentDescriptionTextbox: settingPage.getDocumentDescriptionTextbox(),
        documentCheck: settingPage.getDocumentCheck(),
        requiredDocumentText: settingPage.getRequiredDocumentText()
    };
}

export function getDocumentFormButtons(settingPage: SettingPage) {
    return {
        markasMandatoryText: settingPage.getMarkasMandatoryText(),
        cancelButton: settingPage.getCancelButton(),
        createButton: settingPage.getCreateButton()
    };
}

export function getCreatedDocumentElements(settingPage: SettingPage, documentName: string) {
    return {
        createdDocument: settingPage.createdDocumentByName(documentName),
        documentTypeCustom: settingPage.getDocumentTypeCustom(documentName),
        deleteIconEnabled: settingPage.getDeleteIconEnabled(documentName)
    };
}

export async function navigateToPayeeEntry(settingPage: SettingPage, page: Page): Promise<PayeePage> {
    await settingPage.getPayee().click();
    const payeePage = new PayeePage(page);
    await payeePage.addPayeeButton.click();    
    await payeePage.manuallyEnterEmployeeOption.click();
    return payeePage;
}