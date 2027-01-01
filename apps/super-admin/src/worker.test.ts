// @vitest-environment node
import { describe, expect, it } from "vitest";
import worker from "../worker";

// Answers with the address it was asked for, in place of Cloudflare's files.
const env = { ASSETS: { fetch: async (request: Request) => new Response(request.url) } };

describe("the console's Worker", () => {
  it("sends http to the same address on https", async () => {
    const reply = await worker.fetch(new Request("http://admin.fauward.com/tenants?a=1"), env);
    expect([reply.status, reply.headers.get("location")]).toEqual([308, "https://admin.fauward.com/tenants?a=1"]);
  });

  it("leaves everything on https to the files", async () => {
    const reply = await worker.fetch(new Request("https://admin.fauward.com/tenants"), env);
    expect([reply.status, await reply.text()]).toEqual([200, "https://admin.fauward.com/tenants"]);
  });
});
