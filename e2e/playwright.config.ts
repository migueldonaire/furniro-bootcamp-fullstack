import { defineConfig, devices } from "@playwright/test";

// Tests end-to-end: Playwright opens a real browser, clicks and reads the screen,
// against the real API and the database of the seed (docker compose up -d).
// Docs: https://playwright.dev/docs/test-configuration

const API_URL = "http://localhost:3000/api/v1";
const SHOP_URL = "http://localhost:5173";
const BACKOFFICE_URL = "http://localhost:5174";
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./tests",
  workers: 1, // one test at a time: all of them use the same database
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    trace: "retain-on-failure", // if a test fails, you can replay it step by step
    screenshot: "only-on-failure",
  },

  // One project per web: each one has its own folder of tests and its own URL
  projects: [
    {
      name: "shop",
      testDir: "./tests/shop",
      use: { ...devices["Desktop Chrome"], baseURL: SHOP_URL },
    },
    {
      name: "backoffice",
      testDir: "./tests/backoffice",
      use: { ...devices["Desktop Chrome"], baseURL: BACKOFFICE_URL },
    },
  ],

  // Playwright starts the API and the two webs before the tests (and stops them after).
  // On your computer, if they are already running, it uses them.
  webServer: [
    {
      name: "api",
      command: "npm run start",
      cwd: "../api",
      url: `${API_URL}/health`,
      reuseExistingServer: !isCI,
      timeout: 120_000,
      // The same values as api/.env.example (only for your computer and the CI)
      env: {
        PORT: "3000",
        DATABASE_URL:
          process.env.DATABASE_URL ?? "postgres://furniro:furniro_dev_123@localhost:5432/furniro",
        JWT_SECRET: "e2e-tests-secret-only-for-local",
        CORS_ORIGIN: `${SHOP_URL},${BACKOFFICE_URL}`,
        SHIPPING_COST: "8",
        BREVO_API_KEY: "",
        MAIL_FROM: "furnirobootcampfullstack@gmail.com",
        SHOP_URL,
        // Google test key (always says yes), the same as api/.env.example (FUR-107)
        RECAPTCHA_SECRET: "6LeIxAcTAAAAAGG-vFI1TnRWxMZNFuojJ4WifJWe", // gitleaks:allow
      },
    },
    {
      name: "shop",
      command: "npm run dev",
      cwd: "../shop",
      url: SHOP_URL,
      reuseExistingServer: !isCI,
      env: {
        VITE_API_URL: API_URL,
        // Google test key (always says yes), the same as shop/.env.example (FUR-107)
        VITE_RECAPTCHA_SITE_KEY: "6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI", // gitleaks:allow
      },
    },
    {
      name: "backoffice",
      command: "npm run dev",
      cwd: "../backoffice",
      url: BACKOFFICE_URL,
      reuseExistingServer: !isCI,
      env: {
        VITE_API_URL: API_URL,
        // Google test key (always says yes), the same as backoffice/.env.example (FUR-151)
        VITE_RECAPTCHA_SITE_KEY: "6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI", // gitleaks:allow
      },
    },
  ],
});
