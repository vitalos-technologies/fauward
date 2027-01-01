# The websites on Cloudflare

Vercel switched the projects off in December 2026, when the free plan ran out of computing time. The websites move to Cloudflare one at a time, each one only after it has passed its checks on a test address. The backend stays where it is (`docs/deploy-oracle-prod.md`).

| Address | App | Worker | State |
| --- | --- | --- | --- |
| `admin.fauward.com` | `apps/super-admin` | `fauward-console` | live since 31 Dec 2026 |
| `app.fauward.com`, `demo.fauward.com` | `apps/tenant-portal`, with `apps/fauward-Go` under `/go` | `fauward-app` | live since 1 Jan 2027 |
| `fauward.com`, `www` | `apps/frontend` | `fauward-site` | live since 1 Jan 2027 |
| `fauward.com/ship`, `ship.fauward.com` | `apps/widget` | `fauward-widget` | live since 1 Jan 2027 |
| `status.fauward.com` | `apps/status-dashboard` | – | next |

## Publishing

`.github/workflows/publish.yml`, after a merge to `master` that touches one of the apps, or by hand. It needs the repository secret `CLOUDFLARE_API_TOKEN` (Workers: edit).

## The console

The files that Vite builds, and `index.html` for every other path. Cloudflare serves files without charge; pages pass a few lines of code (`apps/super-admin/worker.ts`) that send http to https. `public/_headers` holds the headers Vercel added (`Strict-Transport-Security`) and the ones a console should have. On `admin.fauward.com` the browser calls `https://api.fauward.com` directly, so signing in works only there.

## The customer portal

Files that Vite builds, plus a few lines of code (`apps/tenant-portal/worker.ts`) for the addresses that are screens rather than files (Fauward Go under `/go`, the portal everywhere else) and for http, which leads to https. The browser calls `https://api.fauward.com` directly.

## The website and the booking widget

Both are Next.js apps that [OpenNext](https://opennext.js.org/cloudflare) turns into a Worker: `npm run build:cloudflare` in the app, then `npx opennextjs-cloudflare populateCache local` and `npx wrangler dev` to try it here.

- **One address, two Workers.** `apps/frontend/worker.ts` hands `/ship`, `/api/embed/token`, `/api/widget` and the widget's own scripts to the widget's Worker. For `next dev`, set `WIDGET_URL` (for example `http://localhost:3002`).
- **The main address is `www.fauward.com`**, as on Vercel: `fauward.com` sends page visits there (307) and answers `/api` and `/embed.js` itself, because customers' sites call it.
- **Next.js 16.4.6, not 15.** In 15.5 React sometimes attached to the page from the wrong place when a script arrived late, and drew the whole page again (1 load in 8 in a test with random delays; none in 84 with 16.4.6).
- **Pages made while building** are published as files and don't change until the next publish. The careers pages ask the jobs feed on every visit.
- **`/embed.js`** is built from `packages/widget-sdk` and published as a file.
- **Firebase in the widget** is loaded only when a booking is saved (`apps/widget/lib/firebaseConfig.ts`). On the server it generates code, which a Worker refuses.
- **Settings.** What the browser gets is read while building: `scripts/build-settings.mjs` takes it from the Worker `fauward-build-settings`, which serves nothing and keeps these public values as plain settings. To change one, edit it there (Workers, fauward-build-settings, Settings) and publish again. Secrets are stored on the Workers themselves, and a publish leaves them as they are: `npx wrangler secret put <NAME>` in the app. `publish.yml` passes none on, because a name that this repository doesn't have falls back to the organisation's shared secret of that name, which belongs to another product.
  - `fauward-widget`: `WIDGET_TOKEN_SECRET`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY`, `PAYSTACK_SECRET_KEY`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`
  - `fauward-site`: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- **The phone check** keeps nothing on the server (`apps/widget/lib/phoneChallenge.ts`), because the Worker that sends a code is rarely the one that checks it.
- **Customers' own domains for the widget** (`apps/widget/lib/vercelDomains.ts`, `edgeConfigAdmin.ts`) still use Vercel's API and don't work on Cloudflare yet. They need Cloudflare for SaaS.
