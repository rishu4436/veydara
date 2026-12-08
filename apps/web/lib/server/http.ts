import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { serverEnv } from "./env";
import { store } from "./store";
import { NextResponse } from "next/server";
import { VeydaraError } from "@veydara/domain";

const buckets = new Map<string, { tokens: number; at: number }>();

function limitedResponse() {
  return NextResponse.json({ error: { code: "RATE_LIMITED", message: "Too many requests to VEYDARA API; slow down." } }, { status: 429, headers: { "retry-after": "60", "cache-control": "no-store" } });
}

/** Only Vercel infrastructure supplies client identity. Other hosts use a shared local bucket. */
export async function rateLimit(req: Request, route: string, perMinute = 30): Promise<NextResponse | null> {
  const env = serverEnv();
  const header = env.VERCEL === "1" ? req.headers.get("x-vercel-forwarded-for")?.trim() : undefined;
  const ip = header && isIP(header) ? header : "unknown";
  if (env.VEYDARA_RATE_LIMIT_KEY) {
    try {
      const db = store();
      if (!db.takeApiBudget) throw new Error("Shared API budget store unavailable");
      // Fixed keyed slots bound persistent cardinality without keeping raw client identities.
      const slot = createHmac("sha256", env.VEYDARA_RATE_LIMIT_KEY).update(ip).digest().readUInt16BE(0);
      return await db.takeApiBudget(route, slot, perMinute) ? null : limitedResponse();
    } catch {
      return NextResponse.json({ error: { code: "BUDGET_UNAVAILABLE", message: "Request budget temporarily unavailable. Try again shortly." } }, { status: 503, headers: { "retry-after": "15", "cache-control": "no-store" } });
    }
  }
  // Per-process fallback when database provisioning has not been explicitly enabled.
  const key = `${route}:${ip}`;
  const now = Date.now();
  const b = buckets.get(key) ?? { tokens: perMinute, at: now };
  b.tokens = Math.min(perMinute, b.tokens + ((now - b.at) / 60_000) * perMinute);
  b.at = now;
  if (b.tokens < 1) {
    buckets.set(key, b);
    return limitedResponse();
  }
  b.tokens -= 1;
  buckets.set(key, b);
  return null;
}

export function errorResponse(e: unknown): NextResponse {
  if (e instanceof VeydaraError) {
    const status = e.code === "INVALID_ADDRESS" || e.code === "UNSUPPORTED_CHAIN" ? 400 : e.code === "RPC_UNAVAILABLE" ? 503 : 502;
    return NextResponse.json({ error: { code: e.code, message: e.message } }, { status });
  }
  // Driver/provider error objects can embed credentials, SQL values or request URLs.
  console.error("VEYDARA request failed with an unexpected server error.");
  return NextResponse.json({ error: { code: "INTERNAL", message: "Unexpected server error" } }, { status: 500 });
}

export function json(data: unknown, init?: ResponseInit) {
  return NextResponse.json(data, { ...init, headers: { "cache-control": "no-store", ...(init?.headers ?? {}) } });
}

/** Reject cross-origin POSTs to state-changing (fork-only) endpoints. */
export function sameOrigin(req: Request): NextResponse | null {
  const origin = req.headers.get("origin");
  if (!origin) return null;
  const host = req.headers.get("host");
  try {
    if (new URL(origin).host === host) return null;
  } catch {
    /* fallthrough */
  }
  return NextResponse.json({ error: { code: "CROSS_ORIGIN", message: "Cross-origin requests to fork endpoints are refused." } }, { status: 403 });
}
