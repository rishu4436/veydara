import { describe, expect, it, vi } from "vitest";
import { createPublicClient, getAddress, http } from "viem";
import { base } from "viem/chains";
import { withPinnedBaseReadRetries } from "../src/pinned-base-transport";

type Reply = { result: string } | { error: { code: number; message: string } };
const lag = { error: { code: -32001, message: "block not found: 0x4085fcd" } };
const owner = getAddress("0x0000000000000000000000000000000000000001");
const blockNumber = 0x4085fcdn;
function fixtures(...replies: Reply[]) {
  const seen: { id: number; method: string; params: unknown[] }[] = [];
  const wait = vi.fn(async (_ms: number) => undefined);
  const fetchFn: typeof fetch = async (url, init) => {
    const raw = init?.body ?? (url instanceof Request ? await url.text() : "");
    const req = JSON.parse(String(raw));
    seen.push(req);
    const next = replies.shift();
    if (!next) throw new Error("Unexpected request in pinned Base fixture");
    return Response.json({ jsonrpc: "2.0", id: req.id, ...next });
  };
  const transport = withPinnedBaseReadRetries(http("https://base.example.invalid", { fetchFn, retryCount: 0 }), wait);
  return { client: createPublicClient({ chain: base, transport }), seen, wait };
}

describe("Base pinned read retry", () => {
  it("recovers an explicit block-not-found by using the identical pinned block every time", async () => {
    const { client, seen, wait } = fixtures(lag, lag, { result: "0x2a" });
    await expect(client.getBalance({ address: owner, blockNumber })).resolves.toBe(42n);
    expect(seen.map(({ method, params }) => [method, params])).toEqual(Array.from({ length: 3 }, () => ["eth_getBalance", [owner, "0x4085fcd"]]));
    expect(wait.mock.calls).toEqual([[250], [600]]);
  });

  it("limits pinned call retries and surfaces permanent block unavailability", async () => {
    const { client, seen, wait } = fixtures(lag, lag, lag);
    await expect(client.request({ method: "eth_call", params: [{ to: owner, data: "0x" }, "0x4085fcd"] })).rejects.toThrow("block not found");
    expect(seen).toHaveLength(3);
    expect(seen.every((r) => r.params[1] === "0x4085fcd")).toBe(true);
    expect(wait.mock.calls).toEqual([[250], [600]]);
  });

  it("does not retry a latest-tag read or send attempt", async () => {
    const { client, seen, wait } = fixtures(lag, lag);
    await expect(client.getBalance({ address: owner })).rejects.toThrow("block not found");
    await expect(client.request({ method: "eth_sendRawTransaction", params: ["0x00"] })).rejects.toThrow("block not found");
    expect(seen.map(({ method }) => method)).toEqual(["eth_getBalance", "eth_sendRawTransaction"]);
    expect(wait).not.toHaveBeenCalled();
  });

  it("does not treat revert text or wrong parameters as a provider block lag", async () => {
    const { client, seen, wait } = fixtures(
      { error: { code: -32000, message: "execution reverted: block not found" } },
      { error: { code: -32602, message: "block not found" } },
    );
    const read = () => client.request({ method: "eth_call", params: [{ to: owner, data: "0x" }, "0x4085fcd"] });
    await expect(read()).rejects.toThrow();
    await expect(read()).rejects.toThrow();
    expect(seen).toHaveLength(2);
    expect(wait).not.toHaveBeenCalled();
  });
});
