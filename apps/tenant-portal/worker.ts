/**
 * The portal's Worker (docs/deploy-cloudflare.md). Cloudflare serves the files itself, free of charge; only
 * an address without a file gets here, and that is a screen of one of the two apps: Fauward Go under /go,
 * the portal everywhere else.
 */
type Env = { ASSETS: { fetch(request: Request): Promise<Response> } };

const worker = {
  fetch(request: Request, env: Env): Promise<Response> | Response {
    const url = new URL(request.url);
    // The API is at api.fauward.com, and a missing script or picture is not a screen.
    if (url.pathname.startsWith("/api/") || /\.[a-z0-9]{2,5}$/i.test(url.pathname)) {
      return new Response("Not found", { status: 404 });
    }
    return env.ASSETS.fetch(new Request(new URL(/^\/go(\/|$)/.test(url.pathname) ? "/go/" : "/", url), request));
  },
};

export default worker;
