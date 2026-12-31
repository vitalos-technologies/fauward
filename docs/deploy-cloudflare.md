# The websites on Cloudflare

Vercel switched the projects off in December 2026, when the free plan ran out of computing time. The websites move to Cloudflare one at a time, each one only after it has passed its checks on a test address. The backend stays where it is (`docs/deploy-oracle-prod.md`).

| Address | App | Worker | State |
| --- | --- | --- | --- |
| `admin.fauward.com` | `apps/super-admin` | `fauward-console` | live since 31 Dec 2026, files only |
| `app.fauward.com`, `demo.fauward.com` | `apps/tenant-portal` | – | next |
| `fauward.com`, `www` | `apps/frontend` | `fauward-site` | on its test address, waits for its settings |
| `fauward.com/ship`, `ship.fauward.com` | `apps/widget` | `fauward-widget` | on its test address, waits for its settings |
| `status.fauward.com` | `apps/status-dashboard` | – | next |

## Publishing

`.github/workflows/publish.yml`, after a merge to `master` that touches one of the apps, or by hand. It needs the repository secret `CLOUDFLARE_API_TOKEN` (Workers: edit).

## The console

It has no code on Cloudflare: the files that Vite builds, and `index.html` for every other path. Cloudflare serves files without charge. `public/_headers` holds the headers Vercel added (`Strict-Transport-Security`) and the ones a console should have. On `admin.fauward.com` the browser calls `https://api.fauward.com` directly, so signing in works only there.

## The website and the booking widget

Both are Next.js apps that [OpenNext](https://opennext.js.org/cloudflare) turns into a Worker: `npm run build:cloudflare` in the app, then `npx opennextjs-cloudflare populateCache local` and `npx wrangler dev` to try it here.

- **One address, two Workers.** `apps/frontend/worker.ts` hands `/ship`, `/api/embed/token`, `/api/widget` and the widget's own scripts to the widget's Worker. For `next dev`, set `WIDGET_URL` (for example `http://localhost:3002`).
- **Pages made while building** are published as files and don't change until the next publish. The careers pages ask the jobs feed on every visit.
- **`/embed.js`** is built from `packages/widget-sdk` and published as a file.
- **Settings.** `publish.yml` names each one: browser settings are repository variables (read while building), the others are repository secrets. One that isn't set in GitHub leaves the Worker's value as it is, and the log names it.
- **The phone check** keeps nothing on the server (`apps/widget/lib/phoneChallenge.ts`), because the Worker that sends a code is rarely the one that checks it.
- **Customers' own domains for the widget** (`apps/widget/lib/vercelDomains.ts`, `edgeConfigAdmin.ts`) still use Vercel's API and don't work on Cloudflare yet. They need Cloudflare for SaaS.
