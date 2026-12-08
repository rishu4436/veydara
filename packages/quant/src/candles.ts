/**
 * Indicator math operates on float64 prices: these are analytics, never token
 * amounts or collateral bounds (which use bigint in @veydara/domain).
 */
export interface Candle {
  openTime: number; // ms epoch UTC
  closeTime: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number | null;
  /** false for the still-forming period; indicators drop it (no look-ahead). */
  closed: boolean;
}

export type Series = (number | null)[];

export function completeCandles(c: Candle[]): Candle[] {
  const byTime = new Map<number, Candle | null>();
  for (const x of c) {
    if (!x.closed || !Number.isSafeInteger(x.openTime) || !Number.isSafeInteger(x.closeTime)
      || x.openTime < 0 || x.closeTime <= x.openTime
      || ![x.open, x.high, x.low, x.close].every(p => Number.isFinite(p) && p > 0)
      || x.high < Math.max(x.open, x.close) || x.low > Math.min(x.open, x.close)) continue;
    const normalized = x.volume == null || !Number.isFinite(x.volume) || x.volume < 0 ? { ...x, volume: null } : x;
    const previous = byTime.get(x.openTime);
    if (previous === undefined) byTime.set(x.openTime, normalized);
    else if (previous && (previous.closeTime !== x.closeTime || previous.open !== x.open || previous.high !== x.high
      || previous.low !== x.low || previous.close !== x.close || previous.volume !== normalized.volume)) {
      // Conflicting observations for the same candle have no authoritative winner.
      byTime.set(x.openTime, null);
    }
  }
  return [...byTime.values()].filter((x): x is Candle => x !== null).sort((a, b) => a.openTime - b.openTime);
}

/** Detect missing periods relative to the requested interval, or infer spacing if unavailable. */
export function detectGaps(c: Candle[], factor = 1.5, expectedIntervalMs?: number): { index: number; gapMs: number }[] {
  if (c.length < (expectedIntervalMs === undefined ? 3 : 2)) return [];
  const d = c.slice(1).map((x, i) => x.openTime - c[i]!.openTime);
  const med = expectedIntervalMs ?? [...d].sort((a, b) => a - b)[Math.floor(d.length / 2)]!;
  return d.flatMap((g, i) => (g > med * factor ? [{ index: i + 1, gapMs: g }] : []));
}

/** Map CMC v5 OHLCV compact rows ([o,h,l,c,v,mcap,openTime,highTime,lowTime,closeTime]) to candles. */
export function fromCmcV5Rows(rows: (number | string | null)[][], nowMs = Date.now()): Candle[] {
  return rows.flatMap((r) => {
    const [o, h, l, cl, v, , ot, , , ct] = r;
    if (typeof o !== "number" || typeof h !== "number" || typeof l !== "number" || typeof cl !== "number") return [];
    const closeTime = Date.parse(String(ct));
    return [{ openTime: Date.parse(String(ot)), closeTime, open: o, high: h, low: l, close: cl, volume: typeof v === "number" ? v : null, closed: closeTime <= nowMs }];
  });
}

export const INTERVAL_MS: Record<string, number> = { "15min": 900_000, "1h": 3_600_000, "4h": 14_400_000, "1d": 86_400_000, "1w": 604_800_000 };

/**
 * Map CMC DEX K-line rows ([open, high, low, close, volume, timestamp, traders]).
 * Timestamp unit is detected (docs: seconds; observed live 2026-11-21: ms).
 * A candle is closed only when openTime + interval <= now (no look-ahead).
 */
export function fromCmcKlineRows(rows: (number | string | null)[][], intervalMs: number, nowMs = Date.now()): Candle[] {
  return rows.flatMap((r) => {
    const [o, h, l, c, v, ts] = r.map((x) => (x === null || x === undefined || (typeof x === "string" && x.trim() === "") ? NaN : Number(x)));
    if (![o, h, l, c, ts].every((x) => Number.isFinite(x))) return [];
    const openTime = ts! < 1e12 ? ts! * 1000 : ts!;
    const closeTime = openTime + intervalMs;
    return [{ openTime, closeTime, open: o!, high: h!, low: l!, close: c!, volume: Number.isFinite(v) ? v! : null, closed: closeTime <= nowMs }];
  });
}

/**
 * Flag candles whose wick extends more than `mult` × the median full range beyond
 * the body — typical of thin DEX liquidity prints. Candles are never altered;
 * callers use this to scale charts robustly and to disclose the outliers.
 */
export function wickOutliers(c: Candle[], mult = 6): { index: number; openTime: number; side: "high" | "low"; price: number }[] {
  if (c.length < 10) return [];
  const ranges = c.map((x) => x.high - x.low).sort((a, b) => a - b);
  const med = ranges[Math.floor(ranges.length / 2)]!;
  if (med <= 0) return [];
  const out: { index: number; openTime: number; side: "high" | "low"; price: number }[] = [];
  c.forEach((x, i) => {
    const top = Math.max(x.open, x.close);
    const bot = Math.min(x.open, x.close);
    if (x.high - top > mult * med) out.push({ index: i, openTime: x.openTime, side: "high", price: x.high });
    if (bot - x.low > mult * med) out.push({ index: i, openTime: x.openTime, side: "low", price: x.low });
  });
  return out;
}
