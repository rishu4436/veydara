"use client";
/**
 * In-app Guardian state: watched addresses, monitor-only policies and the deduplicated
 * alert inbox. Kept in this browser; when signed in with Ethereum, policies and alerts are
 * also persisted server-side (Postgres or the JSON fallback). Nothing is ever acted on.
 */
import { useSyncExternalStore } from "react";
import { authFetch } from "./auth-fetch";
import { useSession } from "./session";
import { DEFAULT_POLICIES, type Alert, type Policy } from "@veydara/protocols";

export interface InboxAlert extends Alert { firstSeen: string; lastSeen: string; acked: boolean; active: boolean }
interface State { watch: string[]; policies: Policy[]; inbox: InboxAlert[] }
const PREFIX = "veydara.guardian.v2";
const empty: State = { watch: [], policies: DEFAULT_POLICIES, inbox: [] };
const cached = new Map<string, State>();
const subs = new Set<() => void>();
const storageKey = (userId: string | null) => userId ? `${PREFIX}.user.${userId}` : `${PREFIX}.guest`;
const notify = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
let viewer: string | null = null;
let generation = 0;
let serverSync = false;

function readFor(userId: string | null): State {
  if (typeof window === "undefined") return empty;
  const key = storageKey(userId);
  const state = cached.get(key);
  if (state) return state;
  let next: State;
  try {
    const j = JSON.parse(localStorage.getItem(key) ?? "null") as Partial<State> | null;
    next = { watch: j?.watch ?? [], policies: (j?.policies ?? DEFAULT_POLICIES).map((p) => ({ ...p, mode: "monitor" as const })), inbox: j?.inbox ?? [] };
  } catch {
    next = empty;
  }
  cached.set(key, next);
  return next;
}
const read = () => readFor(viewer);

function write(s: State) {
  const key = storageKey(viewer);
  cached.set(key, s);
  try { localStorage.setItem(key, JSON.stringify(s)); } catch { /* storage may be disabled */ }
  notify();
}
if (typeof window !== "undefined") window.addEventListener("storage", (e) => {
  if (e.key?.startsWith(PREFIX + ".")) { cached.delete(e.key); notify(); }
});

export function useGuardian(): State {
  const session = useSession();
  const userId = session.data?.userId ?? null;
  return useSyncExternalStore(subscribe, () => readFor(userId), () => empty);
}

const push = (url: string, method: string, body: unknown) => {
  if (serverSync && viewer) authFetch(url, { method, body, viewer }).catch(() => null);
};

export const guardian = {
  /** Scope browser state and writes to the current SIWE account. Never import previous/guest state. */
  async attachServer(userId: string | null) {
    const epoch = ++generation;
    viewer = userId;
    serverSync = false;
    notify();
    if (!userId) return;
    try {
      const r = await authFetch<{ policies: Policy[]; stored: boolean }>("/api/guardian/policies", { viewer: userId });
      if (generation !== epoch) return;
      if (r.stored) write({ ...read(), policies: r.policies.map((p) => ({ ...p, mode: "monitor" })) });
      serverSync = true;
    } catch {
      // Keep this account's browser-local state; do not sync after a failed attach.
    }
  },
  setWatch(watch: string[]) { write({ ...read(), watch: [...new Set(watch.map((a) => a.trim()).filter(Boolean))].slice(0, 5) }); },
  setPolicies(policies: Policy[]) { write({ ...read(), policies: policies.map((p) => ({ ...p, mode: "monitor" })) }); push("/api/guardian/policies", "PUT", { policies: read().policies }); },
  resetPolicies() { write({ ...read(), policies: DEFAULT_POLICIES }); push("/api/guardian/policies", "PUT", { policies: DEFAULT_POLICIES }); },
  /** Merge an evaluation: dedupe by key, keep first-seen, mark resolved ones inactive. */
  ingest(addresses: string[], alerts: Alert[]) {
    const s = read();
    const now = new Date().toISOString();
    const evaluated = new Set(addresses.map((a) => a.toLowerCase()));
    const byKey = new Map(s.inbox.map((a) => [a.key, a]));
    for (const a of s.inbox) if (evaluated.has(a.address.toLowerCase())) byKey.set(a.key, { ...a, active: false });
    for (const a of alerts) {
      const prev = byKey.get(a.key);
      byKey.set(a.key, { ...a, firstSeen: prev?.firstSeen ?? now, lastSeen: now, acked: prev?.acked ?? false, active: true });
    }
    write({ ...s, inbox: [...byKey.values()].sort((x, y) => (x.lastSeen < y.lastSeen ? 1 : -1)).slice(0, 100) });
    if (alerts.length) push("/api/guardian/alerts", "POST", { alerts });
  },
  ack(key: string) { const s = read(); write({ ...s, inbox: s.inbox.map((a) => (a.key === key ? { ...a, acked: true } : a)) }); push("/api/guardian/alerts", "PATCH", { key }); },
  clearResolved() { const s = read(); write({ ...s, inbox: s.inbox.filter((a) => a.active) }); },
};
