/**
 * What the website's Worker decides before the app sees a request (docs/deploy-cloudflare.md).
 */

/**
 * The paths of fauward.com that belong to the booking widget (docs/widget-routing-and-middleware.md). The
 * widget's own scripts and styles are under /_next/static too: Cloudflare serves the website's files itself,
 * so a file asked for here isn't one of them.
 */
const WIDGET_PATHS = [/^\/ship(\/|$)/, /^\/api\/embed\/token\/?$/, /^\/api\/widget(\/|$)/, /^\/_next\/static\//];

export function belongsToWidget(pathname: string): boolean {
  return WIDGET_PATHS.some((path) => path.test(pathname));
}

/** www.fauward.com goes to the address without it, for good. Null for every other host. */
export function withoutWww(url: URL): Response | null {
  if (url.hostname !== "www.fauward.com") return null;
  return new Response(null, { status: 308, headers: { location: `https://fauward.com${url.pathname}${url.search}` } });
}
