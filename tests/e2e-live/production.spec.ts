import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const contract = "0xb20000000000000000000078ee7ce2fe4908108c";
const passport = `/asset/base/${contract}`;
const widths = [[320, 568], [360, 800], [390, 844], [412, 915], [768, 1024], [1280, 720], [1440, 900], [1920, 1080]] as const;
const baseRoutes = ["/", "/account", "/alpha", passport, "/discover", "/fork", "/futures", "/guardian", "/kamino", "/positions", "/strategies"];
const evidenceRoot = process.env.VEYDARA_QA_SCREENSHOTS;

test("read-only live judge journey checks exact market data and a no-wallet simulation", async ({ page }, info) => {
  const evidence = evidenceRoot && (info.project.name ? join(evidenceRoot, info.project.name) : evidenceRoot);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(`${new URL(page.url()).pathname}: ${error.message.replace(/https?:\/\/[^\s)]+/g, "[url]").replace(/[A-Za-z0-9_=-]{24,}/g, "[redacted]").slice(0, 220)}`));
  if (!info.project.name.includes("emulated")) await page.setViewportSize({ width: 1440, height: 900 });
  const response = await page.goto("/", { waitUntil: "domcontentloaded" });
  expect(response?.status()).toBe(200);
  await page.getByRole("link", { name: "Discover", exact: true }).first().click();
  await page.getByRole("row", { name: /NVDAc/ }).first().getByRole("link", { name: /Passport/ }).click();
  await expect(page).toHaveURL(url => url.pathname.toLowerCase() === passport);
  const lens = page.getByRole("region", { name: "Market Lens" });
  await expect(lens).toBeVisible();
  await expect(lens.getByText("Exact token quote", { exact: true })).toBeVisible();
  await expect(lens.getByText(/All issuers/)).toBeVisible();
  await expect(lens.getByText("Protocol oracle (Aave V4)", { exact: true })).toBeVisible();
  await expect(lens.getByText(/last closed.*candle ended/i)).toBeVisible();
  await lens.getByRole("button", { name: "Pro", exact: true }).click();
  await expect(lens.getByLabel("EMA 20/50")).toBeVisible();
  await lens.getByRole("button", { name: "Guided", exact: true }).click();
  await expect(lens.getByLabel("EMA 20/50")).toHaveCount(0);
  await lens.getByRole("button", { name: "Stress this position" }).click();
  const model = page.getByRole("region", { name: "Position stress simulation" });
  await expect(model.getByText(/Aave Spoke block/)).toBeVisible();
  const debt = model.getByLabel(/Hypothetical debt/);
  await debt.fill("1000");
  await expect(model.getByText(/Below the modeled liquidation boundary/)).toBeVisible();
  await debt.fill("100");
  await expect(model.getByText(/Above the modeled boundary/)).toBeVisible();
  if (evidence) {
    mkdirSync(evidence, { recursive: true });
    await page.screenshot({ path: join(evidence, "judge-desktop.png"), animations: "disabled" });
    await page.setViewportSize({ width: 390, height: 844 });
    await model.scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(evidence, "judge-mobile.png"), animations: "disabled" });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("link", { name: "Strategies", exact: true }).first().click();
  await expect(page.getByRole("heading", { name: /Competing plans/ })).toBeVisible();
  if (process.env.VEYDARA_QA_INCLUDE_PROOF === "1") {
    await page.getByRole("link", { name: "Proof Center", exact: true }).first().click();
    await expect(page.getByText(/CMC API evidence/).first()).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("public route smoke, refresh, history and eight viewport widths", async ({ page }, info) => {
  const evidence = evidenceRoot && (info.project.name ? join(evidenceRoot, info.project.name) : evidenceRoot);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(`${new URL(page.url()).pathname}: ${error.message.replace(/https?:\/\/[^\s)]+/g, "[url]").replace(/[A-Za-z0-9_=-]{24,}/g, "[redacted]").slice(0, 220)}`));
  const routes = process.env.VEYDARA_QA_INCLUDE_PROOF === "1" ? [...baseRoutes, "/proof"] : baseRoutes;
  for (const route of routes) {
    await page.setViewportSize({ width: 1440, height: 900 });
    const response = await page.goto(route, { waitUntil: "domcontentloaded" });
    expect.soft(response?.status(), route).toBe(200);
    await expect.soft(page.locator("main"), route).toBeVisible();
    if (route === passport) await expect.soft(page.getByRole("region", { name: "Market Lens" })).toBeVisible();
    if (evidence) {
      mkdirSync(evidence, { recursive: true });
      const name = route === passport ? "asset" : route.slice(1) || "overview";
      await page.screenshot({ path: join(evidence, `${name}-desktop.png`), animations: "disabled" });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.screenshot({ path: join(evidence, `${name}-mobile.png`), animations: "disabled" });
    }
    for (const [width, height] of widths) {
      await page.setViewportSize({ width, height });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect.soft(overflow, `${route} at ${width}px`).toBeLessThanOrEqual(1);
    }
  }
  await page.goto("/");
  await page.getByRole("link", { name: "Discover", exact: true }).first().click();
  await expect(page).toHaveURL(url => url.pathname === "/discover");
  await page.goBack();
  await expect(page).toHaveURL(url => url.pathname === "/");
  await page.goForward();
  await expect(page).toHaveURL(url => url.pathname === "/discover");
  expect((await page.reload({ waitUntil: "domcontentloaded" }))?.status()).toBe(200);
  expect(errors).toEqual([]);
});
