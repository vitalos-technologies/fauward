/**
 * The website's Worker (docs/deploy-cloudflare.md): the app as OpenNext builds it, the widget's paths handed
 * to the widget's Worker, and the header that keeps browsers to https, which Vercel used to add.
 */
// @ts-ignore: exists only once `npm run build:cloudflare` has run
import app from "./.open-next/worker.js";
import { belongsToWidget, toMainAddress } from "./cloudflare/routing";

type Fetcher = { fetch(request: Request): Promise<Response> };
type Env = { WIDGET: Fetcher };
type Context = { waitUntil(promise: Promise<unknown>): void; passThroughOnException(): void };

const worker = {
  async fetch(request: Request, env: Env, ctx: Context): Promise<Response> {
    const url = new URL(request.url);
    if (url.protocol === "http:" && url.hostname.endsWith("fauward.com")) {
      url.protocol = "https:";
      return new Response(null, { status: 308, headers: { location: url.href } });
    }
    const reply: Response =
      toMainAddress(url) ?? (belongsToWidget(url.pathname) ? await env.WIDGET.fetch(request) : await app.fetch(request, env, ctx));
    const response = new Response(reply.body, reply);
    response.headers.set("strict-transport-security", "max-age=63072000");
    return response;
  },
};

export default worker;
