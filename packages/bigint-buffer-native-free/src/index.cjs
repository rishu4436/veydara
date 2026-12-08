"use strict";

// eslint-disable-next-line @typescript-eslint/no-require-imports -- Solana adapter uses this CommonJS entry on multiple Node 22 runtimes.
const { Buffer } = require("buffer");

function decode(bytes, littleEndian) {
  if (!(bytes instanceof Uint8Array)) {
    throw new TypeError("Expected a byte array");
  }
  let n = 0n;
  const length = bytes.length;
  for (let i = 0; i < length; i++) {
    n = (n << 8n) | BigInt(bytes[littleEndian ? length - i - 1 : i]);
  }
  return n;
}

function encode(n, width, littleEndian) {
  if (typeof n !== "bigint" || n < 0n) throw new TypeError("Expected an unsigned bigint");
  // Solana layouts use fixed byte fields; never silently truncate invalid input.
  if (!Number.isSafeInteger(width) || width < 0 || width > 1024 || n >= (1n << (8n * BigInt(width)))) {
    throw new RangeError("Bigint does not fit the requested byte width");
  }
  const output = Buffer.alloc(width);
  for (let i = 0; i < width; i++) {
    output[littleEndian ? i : width - i - 1] = Number(n & 0xffn);
    n >>= 8n;
  }
  return output;
}

// CommonJS named exports are also recognized by the adapter's ESM entry.
exports.toBigIntBE = bytes => decode(bytes, false);
exports.toBigIntLE = bytes => decode(bytes, true);
exports.toBufferBE = (n, width) => encode(n, width, false);
exports.toBufferLE = (n, width) => encode(n, width, true);
