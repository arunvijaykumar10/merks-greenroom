import { Page, Locator } from "@playwright/test";

export class BankUtils {
  private getSecureRandom(): number {
    const array = new Uint32Array(1);
    crypto.getRandomValues(array);
    return array[0] / (0xffffffff + 1);
  }

  private getSecureRandomIndex(arrayLength: number): number {
    return Math.floor(this.getSecureRandom() * arrayLength);
  }

  async selectRandomOptionFromList(
    page: Page,
    options: Locator[],
  ): Promise<void> {
    if (options.length === 0) {
      throw new Error("No options available to select");
    }
    const randomIndex = this.getSecureRandomIndex(options.length);
    if (options[randomIndex]) {
      await options[randomIndex].click();
    } else {
      throw new Error(`Option at index ${randomIndex} is undefined`);
    }
  }

  async selectOption(page: Page, optionText?: string): Promise<void> {
    if (optionText) {
      await page.getByRole("option", { name: optionText }).click();
    } else {
      const options = await page.getByRole("option").all();
      if (options.length > 0) {
        const randomIndex = this.getSecureRandomIndex(options.length);
        await options[randomIndex].click();
      }
    }
  }

  async selectRandomBankOption(
    page: Page,
    bankCombobox: Locator,
    fillBankDetailsCallback?: () => Promise<void>,
  ): Promise<void> {
    await bankCombobox.click();
    const allBankOptions = await page.getByRole("option").all();
    const prefilledBankOptions = [];
    for (const option of allBankOptions) {
      const text = await option.textContent();
      if (text && !text.includes("Enter Manually")) {
        prefilledBankOptions.push(option);
      }
    }

    if (prefilledBankOptions.length === 0) {
      throw new Error("No pre-filled bank options available");
    }

    const randomIndex = this.getSecureRandomIndex(prefilledBankOptions.length);
    const selectedOption = prefilledBankOptions[randomIndex];
    const optionText = await selectedOption.textContent();
    await selectedOption.click();
    console.log(`${optionText} - Pre-filled option selected`);
  }
}
