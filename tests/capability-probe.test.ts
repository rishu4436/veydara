import { expect, it, vi } from "vitest";
import { resolveCapabilities } from "../apps/web/lib/server/capabilities";

const probeState = vi.hoisted(() => ({ rpcStarted: false, sawParallelStart: false }));
vi.mock("@veydara/chains", () => ({
  makeBaseClient: () => ({ getBlockNumber: async () => { probeState.rpcStarted = true; throw new Error("fixture internal provider diagnostic"); } }),
  solanaRpc: () => async () => 10,
}));
vi.mock("@veydara/protocols", () => ({ ADAPTERS: [] }));
vi.mock("@veydara/execution", () => ({ inspectFork: async () => { throw new Error("Local fixture unavailable"); } }));
vi.mock("../apps/web/lib/server/env", () => ({ serverEnv: () => ({ VERCEL: "1" }) }));
vi.mock("../apps/web/lib/server/dataset", () => ({ isFixtureMode: () => false }));
vi.mock("../apps/web/lib/server/store", () => ({ store: () => ({ info: () => ({ kind: "json", detail: "fixture" }) }) }));
vi.mock("../apps/web/lib/server/cmc", () => ({
  cmc: () => ({
    hasKey: true,
    proStatus: { usable: true },
    modeFor: () => "pro",
    ledger: { list: () => [] },
    request: async (name: string) => {
      if (name === "keyInfo") probeState.sawParallelStart = probeState.rpcStarted;
      return name === "keyInfo" ? { ok: true, data: { data: { plan: {} } } } : { ok: true };
    },
  }),
}));

it("keeps provider diagnostics private while preserving accurate capability states", async () => {
  const states = await resolveCapabilities();
  expect(probeState.sawParallelStart).toBe(true);
  expect(states.find(x => x.id === "scan.base")).toMatchObject({ status: "unavailable", evidence: "Provider did not return a valid response." });
  expect(states.find(x => x.id === "scan.solana")?.status).toBe("live-verified");
  expect(states.find(x => x.id === "cmc.plan")?.status).toBe("live-verified");
  expect(JSON.stringify(states)).not.toContain("fixture internal provider diagnostic");
});
