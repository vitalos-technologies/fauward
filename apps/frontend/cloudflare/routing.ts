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

/**
 * Pages of fauward.com are at www.fauward.com, as they were on Vercel. Scripts on customers' own sites call
 * fauward.com itself (`/embed.js`, `/api`), and a browser doesn't follow a redirect there, so those are
 * answered at both addresses. Null when nothing has to move.
 */
export function toMainAddress(url: URL): Response | null {
  if (url.hostname !== "fauward.com" || /^\/(api\/|embed\.js$|_next\/)/.test(url.pathname)) return null;
  return new Response(null, { status: 307, headers: { location: `https://www.fauward.com${url.pathname}${url.search}` } });
}
