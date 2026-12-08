import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

type Codec = {
  toBigIntBE(bytes: Uint8Array): bigint;
  toBigIntLE(bytes: Uint8Array): bigint;
  toBufferBE(n: bigint, width: number): Buffer;
  toBufferLE(n: bigint, width: number): Buffer;
};
const requireHere = createRequire(import.meta.url);
const codec = requireHere("../src/index.cjs") as Codec;

describe("unsigned Solana integer layout codec", () => {
  it("matches binary field order and padding", () => {
    const n = 0x0123456789abcdefn;
    const be = Buffer.from("000123456789abcdef", "hex");
    const le = Buffer.from("efcdab896745230100", "hex");
    expect(codec.toBufferBE(n, 9)).toEqual(be);
    expect(codec.toBufferLE(n, 9)).toEqual(le);
    expect(codec.toBigIntBE(be)).toBe(n);
    expect(codec.toBigIntLE(le)).toBe(n);
  });
  it.each([1, 8, 16, 32])("round-trips the maximum unsigned value for %i bytes", width => {
    const n = (1n << BigInt(width * 8)) - 1n;
    expect(codec.toBigIntBE(codec.toBufferBE(n, width))).toBe(n);
    expect(codec.toBigIntLE(codec.toBufferLE(n, width))).toBe(n);
  });
  it("rejects invalid values instead of silently truncating", () => {
    expect(() => codec.toBufferBE(256n, 1)).toThrow(RangeError);
    expect(() => codec.toBufferLE(-1n, 8)).toThrow(TypeError);
  });
});
