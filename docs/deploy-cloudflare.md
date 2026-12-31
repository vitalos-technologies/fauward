# The websites on Cloudflare

Vercel switched the projects off in December 2026, when the free plan ran out of computing time. The websites move to Cloudflare one at a time, each one only after it has passed its checks on a test address. The backend stays where it is (`docs/deploy-oracle-prod.md`).

| Address | App | Worker | State |
| --- | --- | --- | --- |
| `admin.fauward.com` | `apps/super-admin` | `fauward-console` | files only |
| `app.fauward.com`, `demo.fauward.com` | `apps/tenant-portal` | – | next |
| `fauward.com`, `www` | `apps/frontend` | – | needs a newer Next.js first |
| `ship.fauward.com` | `apps/widget` | – | needs a newer Next.js first |
| `status.fauward.com` | `apps/status-dashboard` | – | next |

## Publishing

`.github/workflows/publish.yml`, after a merge to `master` that touches one of the apps, or by hand. It needs the repository secret `CLOUDFLARE_API_TOKEN` (Workers: edit).

## The console

It has no code on Cloudflare: the files that Vite builds, and `index.html` for every other path. Cloudflare serves files without charge. `public/_headers` holds the headers Vercel added (`Strict-Transport-Security`) and the ones a console should have. On `admin.fauward.com` the browser calls `https://api.fauward.com` directly, so signing in works only there: on the test address the page loads, and the API refuses it.
