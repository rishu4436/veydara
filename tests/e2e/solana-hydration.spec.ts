import { devices, expect, test } from "@playwright/test";

test("Android wallet discovery does not change the first React render", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ ...devices["Pixel 7"], baseURL });
  try {
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.name));
    for (const path of ["/", "/account"]) {
      await page.goto(path);
      await expect(page.getByText("Solana (Wallet Standard)", { exact: true })).toBeVisible();
      await expect(page.getByTestId("fixture-banner")).toBeVisible();
    }
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});
