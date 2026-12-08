/** Read a small JSON request without buffering an arbitrarily large stream. */
type BodyResult = { data: unknown } | { error: Response };

const fail = (status: number, code: string, message: string): BodyResult => ({
  error: Response.json({ error: { code, message } }, { status, headers: { "cache-control": "no-store" } }),
});

export async function readBoundedJson(req: Request, maxBytes: number): Promise<BodyResult> {
  const type = req.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (!type || !/^application\/(?:json|[a-z0-9!#$&^_.+-]+\+json)$/.test(type)) {
    return fail(415, "UNSUPPORTED_MEDIA_TYPE", "Use a JSON request body.");
  }
  const length = req.headers.get("content-length");
  if (length !== null && /^\d+$/.test(length) && Number(length) > maxBytes) {
    return fail(413, "BODY_TOO_LARGE", "The request body exceeds the limit.");
  }
  if (!req.body) return fail(400, "BAD_JSON", "A valid JSON request body is required.");

  const reader = req.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        void reader.cancel().catch(() => undefined);
        return fail(413, "BODY_TOO_LARGE", "The request body exceeds the limit.");
      }
      text += decoder.decode(value, { stream: true });
    }
    return { data: JSON.parse(text + decoder.decode()) as unknown };
  } catch {
    void reader.cancel().catch(() => undefined);
    return fail(400, "BAD_JSON", "A valid JSON request body is required.");
  } finally {
    reader.releaseLock();
  }
}
