import { defineConfig, devices } from "@playwright/test";

const chromiumLaunch = process.env.PW_CHROMIUM_PATH
  ? { executablePath: process.env.PW_CHROMIUM_PATH, args: ["--no-sandbox", "--disable-dev-shm-usage"] }
  : {};

export default defineConfig({
  testDir: "tests/e2e-live",
  workers: 1,
  timeout: 240_000,
  expect: { timeout: 30_000 },
  reporter: "list",
  use: {
    baseURL: process.env.VEYDARA_QA_URL ?? "https://veydara-app.vercel.app",
    viewport: { width: 1440, height: 900 },
    trace: "off",
    proxy: process.env.VEYDARA_QA_PROXY ? { server: process.env.VEYDARA_QA_PROXY } : undefined,
    launchOptions: chromiumLaunch,
  },
  ...(process.env.VEYDARA_QA_MATRIX === "1" ? {
    projects: [
      { name: "chromium", use: { ...devices["Desktop Chrome"], launchOptions: chromiumLaunch } },
      { name: "firefox", use: { ...devices["Desktop Firefox"], launchOptions: {} } },
      { name: "webkit", use: { ...devices["Desktop Safari"], launchOptions: {} } },
      { name: "android-chrome-emulated", use: { ...devices["Pixel 7"], launchOptions: chromiumLaunch } },
      { name: "mobile-safari-emulated", use: { ...devices["iPhone 13"], launchOptions: {} } },
    ],
  } : {}),
});
