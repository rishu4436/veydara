import { describe, expect, it } from "vitest";
import { decodeStressOraclePrice, stressPosition } from "../apps/web/lib/client/stress-model";

describe("single-position stress model", () => {
  it.each([
    [500, 0, 1.82, "above"],
    [500, 25, 1.365, "above"],
    [500, 50, 0.91, "below"],
    [500, 100, 0, "below"],
    [910, 0, 1, "boundary"],
    [250, 25, 2.73, "above"],
  ] as const)("calculates $%d debt with %d%% drop", (debt, drop, expected, state) => {
    const result = stressPosition(10, debt, 130, 7000, drop);
    expect(result?.hf).toBeCloseTo(expected, 12);
    expect(result?.state).toBe(state);
    if (debt === 500) expect(result?.boundary).toBeCloseTo(71.42857142857143, 12);
  });

  it("distinguishes near-threshold positions and positions already below it", () => {
    expect(stressPosition(10, 910 - 1e-9, 130, 7_000, 0)?.state).toBe("above");
    expect(stressPosition(10, 910 + 1e-9, 130, 7_000, 0)?.state).toBe("below");
    expect(stressPosition(10, 950, 130, 7_000, 25)?.startHf).toBeLessThan(1);
  });

  it.each([
    [0, 500, 130, 7000, 25],
    [10, 0, 130, 7000, 25],
    [10, -1, 130, 7000, 25],
    [NaN, 500, 130, 7000, 25],
    [10, 500, Infinity, 7000, 25],
    [10, 500, 0, 7000, 25],
    [10, 500, 130, 7000.5, 25],
    [10, 500, 130, 10_001, 25],
    [10, 500, 130, 0, 25],
    [10, 500, 130, 7000, -1],
    [10, 500, 130, 7000, 101],
    [1e9 + 1, 500, 130, 7000, 25],
    [10, 1e12 + 1, 130, 7000, 25],
    [Number.MIN_VALUE, 500, 130, 7000, 25],
    [10, Number.MIN_VALUE, 130, 7000, 25],
    [10, 500, Number.MIN_VALUE, 7000, 25],
  ])("refuses invalid or non-finite results: %s / %s / %s / %s / %s", (...args) => {
    expect(stressPosition(args[0], args[1], args[2], args[3], args[4])).toBeNull();
  });

  it("preserves valid small and large finite simulations", () => {
    expect(stressPosition(1e-12, 1e-12, 130, 7000, 25)?.hf).toBeCloseTo(68.25);
    expect(stressPosition(1e9, 1e12, 1e12, 10_000, 25)?.hf).toBeCloseTo(7.5e8);
  });

  it("preserves economic monotonicity for a seeded range of positions", () => {
    let seed = 0x91d9a82a;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    for (let i = 0; i < 300; ++i) {
      const amount = 0.0001 + random() * 1e7;
      const debt = 0.01 + random() * 1e9;
      const price = 0.00001 + random() * 1e5;
      const bps = 1 + Math.floor(random() * 10_000);
      const drop = random() * 99;
      const base = stressPosition(amount, debt, price, bps, drop)!;
      expect(stressPosition(amount * 1.01, debt, price, bps, drop)!.hf).toBeGreaterThan(base.hf);
      expect(stressPosition(amount, debt * 0.99, price, bps, drop)!.hf).toBeGreaterThan(base.hf);
      expect(stressPosition(amount, debt, price, bps, drop + 1)!.hf).toBeLessThan(base.hf);
    }
  });

  it("decodes only valid unsigned oracle prices with usable decimal precision", () => {
    expect(decodeStressOraclePrice("13000000000", 8)).toBe(130);
    expect(decodeStressOraclePrice("13000000000", 9)).toBe(13);
    expect(decodeStressOraclePrice("0", 8)).toBeNull();
    expect(decodeStressOraclePrice("-13000000000", 8)).toBeNull();
    expect(decodeStressOraclePrice("1e10", 8)).toBeNull();
    expect(decodeStressOraclePrice("13000000000", 1.5)).toBeNull();
    expect(decodeStressOraclePrice("13000000000", -8)).toBeNull();
    expect(decodeStressOraclePrice("13000000000", 255)).toBeNull();
  });
});
