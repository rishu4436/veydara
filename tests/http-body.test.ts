import { describe, expect, it } from "vitest";
import { readBoundedJson } from "../apps/web/lib/server/http-body";

const url = "http://127.0.0.1:3000/fixture";
const request = (body: string, type = "application/json") => new Request(url, { method: "POST", headers: { "content-type": type }, body });

describe("bounded JSON request reader", () => {
  it("decodes UTF-8 JSON and accepts exactly the budget", async () => {
    const body = JSON.stringify({ name: "₹" });
    expect(await readBoundedJson(request(body, "application/json; charset=utf-8"), Buffer.byteLength(body))).toEqual({ data: { name: "₹" } });
  });

  it("decodes vendor JSON media types", async () => {
    expect(await readBoundedJson(request("{}", "application/vnd.veydara.fixture+json"), 2)).toEqual({ data: {} });
  });

  it("reports validation errors without echoing the body", async () => {
    const result = await readBoundedJson(request("not json"), 40);
    expect(result).toHaveProperty("error.status", 400);
    if ("error" in result) {
      expect(await result.error.json()).toEqual({ error: { code: "BAD_JSON", message: "A valid JSON request body is required." } });
    }
    expect(await readBoundedJson(request("{}", "text/plain"), 40)).toHaveProperty("error.status", 415);
  });

  it("rejects an ordinary JSON body above a small test budget even without a length header", async () => {
    const body = request(JSON.stringify({ name: "fixture" }));
    expect(body.headers.has("content-length")).toBe(false);
    expect(await readBoundedJson(body, 12)).toHaveProperty("error.status", 413);
  });

  it("rejects an ordinary declared size above the budget", async () => {
    const body = JSON.stringify({ name: "fixture" });
    const req = new Request(url, { method: "POST", headers: { "content-type": "application/json", "content-length": String(Buffer.byteLength(body)) }, body });
    expect(await readBoundedJson(req, 12)).toHaveProperty("error.status", 413);
  });
});
