import { readBoundedJson } from "@/lib/server/http-body";
import { z } from "zod";
import { PRESETS } from "@veydara/intent";
import { currentSession, strictSameOrigin } from "@/lib/server/auth";
import { checkCsrf } from "@veydara/auth";
import { errorResponse, json, rateLimit } from "@/lib/server/http";
import { runIntent } from "@/lib/server/intent";

export const dynamic = "force-dynamic";

const B = z.object({ address: z.string().regex(/^0x[0-9a-fA-F]{40}$/), text: z.string().max(500).default(""), preset: z.string().max(32).optional() });

export async function GET() {
  return json({ presets: PRESETS });
}

/** Parse a goal deterministically into bounded constraints, then run the constrained Solver Arena. Read-only: nothing is signed. */
export async function POST(req: Request) {
  const bad = strictSameOrigin(req) ?? await rateLimit(req, "intent", 20);
  if (bad) return bad;
  const parsedBody = await readBoundedJson(req, 16 * 1024);
  if ("error" in parsedBody) return parsedBody.error;
  const b = B.safeParse(parsedBody.data);
  if (!b.success) return json({ error: { code: "BAD_REQUEST", message: b.error.issues.map((i) => i.message).join("; ") } }, { status: 400 });
  try {
    const session = await currentSession(req);
    if (session && !checkCsrf(session, req.headers.get("x-csrf-token"))) {
      return json({ error: { code: "CSRF", message: "Missing or invalid CSRF token." } }, { status: 403 });
    }
    return json(await runIntent({ user: b.data.address, text: b.data.text, preset: b.data.preset }, session?.userId ?? null));
  } catch (e) {
    return errorResponse(e);
  }
}
