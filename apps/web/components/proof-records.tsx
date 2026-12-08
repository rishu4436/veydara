"use client";

import { useQuery } from "@tanstack/react-query";
import type { ExecutionRecord } from "@veydara/execution";
import { getJson } from "@/lib/client/api";
import { useSession } from "@/lib/client/session";
import { RecordCard } from "./fork-ui";

type IntentRow = { id: string; label: string; outcome: string; createdAt: string; record: { parse: { constraints: Record<string, unknown> | null }; solution: { chosen: string | null; target: { hf: number; binding: string } } | null; blockNumber: string } };

type ProofResponse = { viewer: string | null; records: (ExecutionRecord & { origin: string })[]; intents: IntentRow[]; store: { kind: string } };

function useProofRecords() {
  const session = useSession();
  const viewer = session.data?.userId ?? null;
  const q = useQuery({
    queryKey: ["proof-records", viewer],
    queryFn: async () => {
      const data = await getJson<ProofResponse>("/api/proof/records");
      if (data.viewer !== viewer) throw new Error("The signed-in account changed.");
      return data;
    },
    enabled: session.isSuccess,
    staleTime: 15_000,
  });
  return { q, viewer };
}

export function IntentRecords() {
  const { q, viewer } = useProofRecords();
  const rows = q.data?.intents ?? [];
  return (
    <section className="space-y-3" aria-label="Intent solves">
      <div>
        <h2 className="eyebrow">Intent solves</h2>
        <p className="mt-1 text-[12px] text-faint">Capital Intent Engine runs: the typed constraints, the effective target and the chosen plan. Read-only analysis; nothing was signed. Store: {q.data?.store.kind ?? "…"}.</p>
      </div>
      {q.isError && <p role="status" className="card p-5 text-[12.5px] text-amber">Intent records are unavailable right now.</p>}
      {q.data && rows.length === 0 && <p className="card p-5 text-[12.5px] text-muted">{viewer ? "No intent solves recorded yet." : "Sign in with Ethereum to save and see your own intent solves."}</p>}
      {rows.length > 0 && (
        <ul className="card divide-y divide-line/50 text-[12px]">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-2 px-4 py-2">
              <span className="rounded-full border border-line px-2 py-0.5 text-[10.5px] text-muted">{r.label}</span>
              <span className={r.outcome === "solved" || r.outcome === "protect-report" ? "text-mint" : "text-amber"}>{r.outcome}</span>
              <span className="text-faint">{new Date(r.createdAt).toLocaleString()} · block {r.record.blockNumber || "—"}</span>
              {r.record.solution && <span>target HF ≥ {r.record.solution.target.hf} · chosen {r.record.solution.chosen ?? "none"}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function ForkRecords() {
  const { q } = useProofRecords();
  const recs = q.data?.records ?? [];
  return (
    <section className="space-y-3" aria-label="Fork executions">
      <div>
        <h2 className="eyebrow">Fork executions</h2>
        <p className="mt-1 text-[12px] text-faint">Committed demo evidence and your own signed-in history from a local Anvil fork of Base (chain 31337). Hashes are fork transactions and do not exist on Base mainnet.</p>
      </div>
      {q.isLoading && <div className="card h-24 animate-pulse" />}
      {q.isError && <p role="status" className="card p-5 text-[12.5px] text-amber">Fork evidence is unavailable right now.</p>}
      {q.data && recs.length === 0 && <p className="card p-5 text-[12.5px] text-muted">No fork runs recorded yet.</p>}
      {recs.map((r) => <RecordCard key={`${r.origin}-${r.id}`} rec={r} origin={r.origin} />)}
    </section>
  );
}
