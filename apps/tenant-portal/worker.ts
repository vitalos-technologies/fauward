/**
 * The portal's Worker (docs/deploy-cloudflare.md). Cloudflare serves the files itself, free of charge. What gets
 * here is a screen of one of the two apps, Fauward Go under /go and the portal everywhere else: an address
 * without a file, and the two first pages (run_worker_first in wrangler.jsonc), so that http leads to https.
 */
type Env = { ASSETS: { fetch(request: Request): Promise<Response> } };

const worker = {
  fetch(request: Request, env: Env): Promise<Response> | Response {
    const url = new URL(request.url);
    if (url.protocol === "http:" && url.hostname.endsWith(".fauward.com")) {
      url.protocol = "https:";
      return new Response(null, { status: 308, headers: { location: url.href } });
    }
    // The API is at api.fauward.com, and a missing script or picture is not a screen.
    if (url.pathname.startsWith("/api/") || /\.[a-z0-9]{2,5}$/i.test(url.pathname)) {
      return new Response("Not found", { status: 404 });
    }
    return env.ASSETS.fetch(new Request(new URL(/^\/go(\/|$)/.test(url.pathname) ? "/go/" : "/", url), request));
  },
};

export default worker;
