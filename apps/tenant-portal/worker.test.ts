// @vitest-environment node
// A Worker is not a browser: in jsdom its requests clash with Node's own.
import { describe, expect, it } from "vitest";
import worker from "./worker";

// Answers with the address it was asked for, in place of Cloudflare's files.
const env = { ASSETS: { fetch: async (request: Request) => new Response(new URL(request.url).pathname) } };
const ask = async (url: string) => worker.fetch(new Request(url), env);

describe("the portal's Worker", () => {
  it("sends http to the same address on https", async () => {
    const reply = await ask("http://app.fauward.com/go/?a=1");
    expect([reply.status, reply.headers.get("location")]).toEqual([308, "https://app.fauward.com/go/?a=1"]);
  });

  it("answers a screen with the right app, and https is never sent on", async () => {
    for (const [path, page] of [["/", "/"], ["/login", "/"], ["/go/", "/go/"], ["/go/login", "/go/"], ["/gold", "/"]]) {
      const reply = await ask(`https://demo.fauward.com${path}`);
      expect([path, reply.status, await reply.text()]).toEqual([path, 200, page]);
    }
  });

  it("has no screen for a missing file or for the API", async () => {
    expect((await ask("https://app.fauward.com/missing.js")).status).toBe(404);
    expect((await ask("https://app.fauward.com/api/x")).status).toBe(404);
  });
});
