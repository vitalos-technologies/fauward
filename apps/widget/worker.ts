/**
 * The widget's Worker (docs/deploy-cloudflare.md): the app as OpenNext builds it, and the header that keeps
 * browsers to https, which Vercel used to add.
 */
// @ts-ignore: exists only once `npm run build:cloudflare` has run
import app from "./.open-next/worker.js";

type Context = { waitUntil(promise: Promise<unknown>): void; passThroughOnException(): void };

const worker = {
  async fetch(request: Request, env: unknown, ctx: Context): Promise<Response> {
    const reply: Response = await app.fetch(request, env, ctx);
    const response = new Response(reply.body, reply);
    response.headers.set("strict-transport-security", "max-age=63072000");
    return response;
  },
};

export default worker;
