import { currentSession } from "@/lib/server/auth";
import { errorResponse, json, rateLimit } from "@/lib/server/http";
import { proofRecords } from "@/lib/server/fork";
import { store } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** Only curated fork fixtures are public. Persisted records belong to the current session. */
export async function GET(req: Request) {
  const limited = await rateLimit(req, "proof-records", 20);
  if (limited) return limited;
  try {
    const userId = (await currentSession(req))?.userId ?? null;
    const intents = userId ? (await store().listUserProofs(userId, "intent-solve", 20)).map((p) => ({ id: p.id, label: p.label, outcome: p.outcome, createdAt: p.createdAt, record: p.record })) : [];
    return json({ viewer: userId, records: await proofRecords(userId), intents, store: { kind: store().info().kind } }, { headers: { vary: "Cookie" } });
  } catch (e) {
    return errorResponse(e);
  }
}
