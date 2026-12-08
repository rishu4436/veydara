import { expect, test } from "@playwright/test";

test("fork reserves missing: intent controls explain and block preparation", async ({ page }) => {
  await page.route("**/api/fork/status", route => route.fulfill({ json: {
    status: "ok",
    fork: { chainId: 31337, forkBlockNumber: "60315121", currentBlock: "60315121", upstreamHost: "fixture" },
    accounts: [{ address: "0x0000000000000000000000000000000000000001", eth: "100", balances: { NVDAc: "1", USDC: "30" } }],
    reserves: null,
  } }));
  await page.goto("/fork");
  await expect(page.getByText(/Fork reserve metadata is unavailable/)).toBeVisible();
  await expect(page.getByRole("button", { name: /Prepare: validate/ })).toBeDisabled();
});
