/**
 * GET /embed.js: the widget's script, as `npm run build --workspace=packages/widget-sdk` makes it.
 * It is read while the site is built and published as a file: Cloudflare has no disk to read it from later.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";

export const dynamic = "force-static";

export function GET() {
  const js = readFileSync(join(process.cwd(), "../../packages/widget-sdk/dist/embed.js"), "utf-8");
  return new Response(js, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
