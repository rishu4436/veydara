import { describe, expect, it } from "vitest";
import { stressPosition } from "../apps/web/lib/client/stress-model";
describe("single-position stress model", () => {
  it("uses the oracle and reports the modeled crossing", () => {
    const above = stressPosition(10, 500, 130, 7_000, 25);
    expect(above?.hf).toBeCloseTo(1.365);
    expect(above?.boundary).toBeCloseTo(71.428571);
    expect(above?.state).toBe("above");
    expect(stressPosition(10, 500, 130, 7_000, 50)?.state).toBe("below");
    expect(stressPosition(10, 910, 130, 7_000, 0)?.state).toBe("boundary");
  });
  it("shows increased room with less debt", () => {
    expect(stressPosition(10, 450, 130, 7_000, 25)!.roomPct).toBeGreaterThan(stressPosition(10, 500, 130, 7_000, 25)!.roomPct);
  });
  it("never estimates with missing or invalid inputs", () => {
    expect(stressPosition(10, 0, 130, 7_000, 25)).toBeNull();
    expect(stressPosition(10, 500, NaN, 7_000, 25)).toBeNull();
    expect(stressPosition(10, 500, 130, 10_001, 25)).toBeNull();
    expect(stressPosition(10, 500, 130, 7_000, -1)).toBeNull();
  });
});
