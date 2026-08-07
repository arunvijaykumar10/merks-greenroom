import { defineConfig } from "@playwright/test";
import dotenv from "dotenv";
import path from "node:path";

dotenv.config({ path: path.resolve(__dirname, ".env") });
export default defineConfig({
  testDir: "./tests",

  fullyParallel: false,

  forbidOnly: !!process.env.CI,

  retries: 0,

  workers: 1,

  reporter: "line",

  timeout: 600000,

  use: {
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    actionTimeout: 60000,
    navigationTimeout: 60000,
    headless: false,
  },

  projects: [
    {
      name: "chromium",
      use: {
        launchOptions: {
          args: ["--start-maximized", "--disable-notifications"],
        },
        viewport: null,
      },
    },
  ],

  expect: {
    timeout: 40000,
  },
});
