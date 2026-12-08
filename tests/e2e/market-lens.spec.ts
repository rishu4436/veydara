import { expect, test } from "@playwright/test";

const address = "0xb20000000000000000000078ee7ce2fe4908108c";
const spoke = "0x17905Db0e4A3514467539956c084180616AE7B8D";
const unavailable = { status: "unavailable", code: "FIXTURE", reason: "Deliberately absent test feed" };
test("Market Lens keeps research and the simulated stress test separate", async ({ page }) => {
  await page.route("**/api/asset?*", route => route.fulfill({ json: {
    chain: "base", address, identity: { status: "verified", display: { symbol: "NVDAc", name: "NVIDIA Corporation" }, reasons: [] },
    registry: null, onchain: unavailable, cmcListing: unavailable, cmcQuote: unavailable, dex: unavailable, rwa: unavailable,
    aave: { listed: true, spoke, oracle: unavailable },
    session: null, priceDisagreement: null,
  } }));
  await page.route("**/api/aave/market", route => route.fulfill({ json: {
    market: { spoke, blockNumber: "123", oracleDecimals: 8, liquidation: { targetHealthFactor: "1050000000000000000" },
      reserves: [{ underlying: address, price: "13000000000", collateralFactorBps: 7000, paused: false, frozen: false, spokeHalted: false, spokeActive: true, symbol: "NVDAc", decimals: 8, maxLiquidationBonusBps: 10550, liquidationFeeBps: 1000, collateralRiskBps: 0, suppliedAssets: "0", addCapTokens: null, borrowable: false }] },
  } }));
  await page.route("**/api/ohlcv?*", route => route.fulfill({ json: unavailable }));
  await page.route("**/api/research?*", route => route.fulfill({ json: { horizons: [], consensus: { aligned: "mixed", detail: "Fixture" }, disclaimer: "" } }));
  await page.goto(`/asset/base/${address}`);
  await expect(page.getByRole("region", { name: "Market Lens" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "EMA 20/50" })).toHaveCount(0);
  await page.getByRole("button", { name: "Pro", exact: true }).click();
  await expect(page.getByRole("checkbox", { name: "EMA 20/50" })).toBeVisible();
  await page.getByRole("button", { name: "Stress this position" }).click();
  const panel = page.getByRole("region", { name: "Position stress simulation" });
  await expect(panel).toContainText("Above the modeled boundary");
  await panel.getByLabel("Hypothetical debt").fill("900");
  await expect(panel).toContainText("Below the modeled liquidation boundary");
  const slider = panel.getByRole("slider", { name: /Oracle price drop/ });
  await slider.press("End");
  await expect(slider).toHaveValue("100");
  await expect(panel.getByRole("img", { name: "Simulated health factor 0.00; modeled boundary 1.00" })).toBeVisible();
  await panel.getByLabel("Hypothetical debt").fill("");
  await expect(panel).toContainText("Enter a positive collateral amount and debt");
  await expect(panel.getByText("Health factor after the drop")).toHaveCount(0);
  await panel.getByLabel("Hypothetical debt").fill("0");
  await expect(panel).toContainText("No debt. No modeled liquidation exposure.");
  await expect(panel.getByText("Health factor after the drop")).toHaveCount(0);
});
