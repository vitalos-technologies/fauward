/**
 * The console's Worker (docs/deploy-cloudflare.md): http leads to https, and everything else is a file, which
 * Cloudflare serves. Scripts and pictures don't come through here (run_worker_first in wrangler.jsonc).
 */
type Env = { ASSETS: { fetch(request: Request): Promise<Response> } };

const worker = {
  fetch(request: Request, env: Env): Promise<Response> | Response {
    const url = new URL(request.url);
    if (url.protocol === "http:" && url.hostname.endsWith(".fauward.com")) {
      url.protocol = "https:";
      return new Response(null, { status: 308, headers: { location: url.href } });
    }
    return env.ASSETS.fetch(request);
  },
};

export default worker;
