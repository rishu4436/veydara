import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

describe("Solana dependency compatibility", () => {
  it("loads the same legacy web3 RPC client and returns a slot from local fixture transport", async () => {
    const fromWeb = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
    const sdk = fromWeb("@solana/web3.js") as {
      Connection: new (url: string, config: { fetch: typeof fetch }) => { getSlot: () => Promise<number> };
    };
    const transport: typeof fetch = async (_input, options) => {
      const request = JSON.parse(String(options?.body)) as { id: string; method: string; jsonrpc: string };
      expect(request).toMatchObject({ jsonrpc: "2.0", method: "getSlot", id: expect.any(String) });
      return new Response(JSON.stringify({ jsonrpc: "2.0", id: request.id, result: 31415 }), {
        headers: { "Content-Type": "application/json" },
      });
    };
    const rpc = new sdk.Connection("https://fixture.invalid", { fetch: transport });
    await expect(rpc.getSlot()).resolves.toBe(31415);
  });
  it("loads the Kamino SDK without a native bigint addon", () => {
    const fromKamino = createRequire(new URL("../../kamino/package.json", import.meta.url));
    const sdk = fromKamino("@kamino-finance/klend-sdk") as { KaminoMarket?: { load?: unknown } };
    expect(sdk.KaminoMarket?.load).toBeTypeOf("function");
  });
});
