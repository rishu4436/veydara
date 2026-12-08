"use client";
import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import type { AssetIntel } from "@/lib/server/asset";
import type { AaveMarket } from "@veydara/protocols";
import { fmtUsd, getJson } from "@/lib/client/api";
import { decodeStressOraclePrice, stressPosition } from "@/lib/client/stress-model";

const healthFactorText = (n: number) => n !== 1 && Math.abs(n - 1) < 0.005
  ? (n < 1 ? "< 1.00" : "> 1.00") : n.toFixed(2);
const cash = (n: number | string | null) => n == null ? "Unavailable" : fmtUsd(String(n));
export function MarketLens({ a, symbol, sources, chart }: {
  a: AssetIntel;
  symbol: string;
  sources: ReactNode;
  chart: (state: { pro: boolean; boundary?: number }) => ReactNode;
}) {
  const [pro, setPro] = useState(false);
  const [opened, setOpen] = useState(false);
  const [amount, setAmount] = useState("10");
  const [debt, setDebt] = useState("500");
  const [drop, setDrop] = useState(25);
  const [overlay, setOverlay] = useState(false);
  const q = useQuery({ queryKey: ["aave-market"], queryFn: () => getJson<{ market: AaveMarket }>("/api/aave/market"), enabled: opened && a.aave.listed, staleTime: 30_000 });
  const m = q.data?.market;
  const r = a.aave.listed && m?.spoke.toLowerCase() === a.aave.spoke.toLowerCase() ? m?.reserves.find(x => x.underlying.toLowerCase() === a.address.toLowerCase()) : undefined;
  const quote = a.cmcQuote.status === "ok" ? a.cmcQuote : null;
  const liquidity = a.dex.status === "ok" ? a.dex.liquidityUsd : null;
  const price = r && m ? decodeStressOraclePrice(r.price, m.oracleDecimals) : null;
  const active = r && r.spokeActive && !r.spokeHalted && !r.paused;
  const amountValue = amount.trim() === "" ? NaN : Number(amount);
  const debtValue = debt.trim() === "" ? NaN : Number(debt);
  const noDebt = debtValue === 0 && Number.isFinite(amountValue) && amountValue > 0 && amountValue <= 1e9;
  const oracleUpdate = a.aave.listed && a.aave.oracle.status === "ok" ? a.aave.oracle.updatedAt : null;
  const result = opened && active && price != null && !q.isError
    ? stressPosition(amountValue, debtValue, price, r.collateralFactorBps, drop) : null;
  const stressLabel = "Stress this position";
  const summary = [
    ["Exact token quote", cash(quote?.priceUsd ?? null), quote ? `CMC · ${quote.provenance.freshness}` : "CMC quote unavailable"],
    ["24h change", quote?.percentChange24h == null ? "Unavailable" : `${quote.percentChange24h.toFixed(2)}%`, "CMC exact listing"],
    ["DEX liquidity", liquidity == null ? "Unavailable" : fmtUsd(liquidity, { compact: true }), "Not borrowing liquidity"],
    ["Stock market session", a.session?.status ?? "Not available", "Separate from on-chain trading"],
  ];
  return <section aria-label="Market Lens" className="space-y-3">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="eyebrow text-mint">Market Lens</p><h2 className="font-display text-2xl">Price, liquidity and lending risk</h2></div>
      <div className="flex flex-wrap gap-2" aria-label="Market Lens controls">
        <button type="button" aria-pressed={!pro} className="rounded-md border border-line px-3 py-2 aria-pressed:border-mint aria-pressed:text-mint" onClick={() => setPro(false)}>Guided</button>
        <button type="button" aria-pressed={pro} className="rounded-md border border-line px-3 py-2 aria-pressed:border-mint aria-pressed:text-mint" onClick={() => setPro(true)}>Pro</button>
        {a.aave.listed && <button type="button" aria-expanded={opened} aria-controls="position-stress" className="rounded-md border border-ice bg-raised px-3 py-2 text-ice" onClick={() => setOpen(x => !x)}>{opened ? "Close stress test" : stressLabel}</button>}
      </div>
    </div>
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line lg:grid-cols-4">
      {summary.map(([label, value, note]) => <div key={label} className="min-w-0 bg-surface p-3"><dt className="text-xs text-muted">{label}</dt><dd className="num break-words text-lg">{value}</dd><dd className="text-xs text-faint">{note}</dd></div>)}
    </dl>
    <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(275px,330px)]">
      <div className="min-w-0">{chart({ pro, boundary: opened && overlay ? result?.boundary : undefined })}
        {opened && result && overlay && <p className="mt-2 text-xs text-amber">The dashed scenario line appears only if {cash(result.boundary)} fits the visible DEX price scale. It is an oracle boundary, not token market support.</p>}
      </div>
      <aside className="min-w-0 space-y-3" aria-label="Sources and position simulation">
        {opened && <section id="position-stress" className="card space-y-3 p-4" aria-label="Position stress simulation">
          <p className="eyebrow text-amber">Simulation · No wallet</p>
          <h3 className="font-display text-xl">If the oracle price falls</h3>
          <label className="block text-xs">Hypothetical {symbol} collateral<input className="mt-1 block w-full rounded-md border border-line bg-raised p-2" type="number" min="0" max="1000000000" step="any" value={amount} onChange={e => setAmount(e.target.value)} /></label>
          <label className="block text-xs">Hypothetical debt (USD equivalent)<input className="mt-1 block w-full rounded-md border border-line bg-raised p-2" type="number" min="0" max="1000000000000" step="any" value={debt} onChange={e => setDebt(e.target.value)} /></label>
          <label className="block text-xs">Oracle price drop: {drop}%<input className="mt-2 block w-full accent-[var(--color-mint)]" type="range" min={0} max={100} value={drop} onChange={e => setDrop(Number(e.target.value))} /></label>
          {q.isLoading && <p role="status" className="text-xs text-muted">Reading the Aave reserve and oracle at a pinned block…</p>}
          {!q.isLoading && (!r || q.isError) && <p role="status" className="text-xs text-amber">Verified reserve data unavailable. No simulation is shown.</p>}
          {r && (r.paused || r.spokeHalted || !r.spokeActive) && <p role="status" className="text-xs text-amber">This reserve or spoke is not active for this preview.</p>}
          {active && !q.isError && (noDebt
            ? <p role="status" className="text-xs text-muted">No debt. No modeled liquidation exposure.</p>
            : price == null
              ? <p role="status" className="text-xs text-amber">Valid oracle price unavailable. No simulation is shown.</p>
              : !result && <p role="status" className="text-xs text-amber">Enter a positive collateral amount and debt within the displayed input limits. A valid collateral factor is required.</p>)}
          {result && <div aria-live="polite" className="space-y-1 rounded-lg border border-line bg-raised p-3 text-xs">
            <p className="text-muted">Health factor after the drop</p>
            <p className={`num text-2xl ${result.state === "above" ? "text-mint" : "text-amber"}`}>{result.state === "boundary" ? "1.00" : healthFactorText(result.hf)}</p>
            <p>{result.state === "below" ? "Below the modeled liquidation boundary." : result.state === "boundary" ? "At the modeled liquidation boundary." : "Above the modeled boundary. Not a safety guarantee."}</p>
            <p>From {healthFactorText(result.startHf)} · stressed oracle {cash(result.stressed)}</p>
            <p>1.00 boundary at {cash(result.boundary)}{result.roomPct > 0 ? ` (${result.roomPct.toFixed(1)}% below the starting oracle)` : ""}</p>
          </div>}
          {result && <div role="img" aria-label={`Simulated health factor ${result.state === "boundary" ? "1.00" : healthFactorText(result.hf)}; modeled boundary 1.00`} className="relative my-3 h-3 rounded-full bg-line">
            <span className="absolute inset-y-0 left-0 w-1/2 rounded-l-full bg-danger/35" />
            <span className="absolute inset-y-0 left-1/2 z-10 border-l border-dashed border-amber" />
            <span className={`absolute top-1/2 z-20 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-surface ${result.state === "above" ? "bg-mint" : "bg-amber"}`} style={{ left: `${Math.max(2, Math.min(98, result.hf * 50))}%` }} />
          </div>}
          {result && <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={overlay} onChange={e => setOverlay(e.target.checked)} /> Show simulated boundary on chart</label>}
          {r && m && !q.isError && <p className="text-xs text-faint">Aave Spoke block {m.blockNumber} · oracle {cash(price)} · collateral factor {(r.collateralFactorBps / 100).toFixed(2)}%.</p>}
          {r && m && !q.isError && <p className="text-xs text-amber">A pinned block does not prove price freshness. {oracleUpdate ? `Latest separate Aave feed report: ${oracleUpdate}.` : "Feed update time unavailable."} The oracle may lag the market.</p>}
          <p className="text-xs text-faint">One collateral asset, constant USD debt. Excludes interest, fees, other positions and eligibility. No orders, approvals or signatures.</p>
        </section>}
        {sources}
      </aside>
    </div>
  </section>;
}
