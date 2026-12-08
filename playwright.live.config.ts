import { defineConfig } from "@playwright/test";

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
    launchOptions: process.env.PW_CHROMIUM_PATH
      ? { executablePath: process.env.PW_CHROMIUM_PATH, args: ["--no-sandbox", "--disable-dev-shm-usage"] }
      : {},
  },
});
