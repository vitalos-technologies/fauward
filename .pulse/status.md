# Fauward: status

_Updated 3 December 2026 by Claude (build lead)._

## Live
- api.fauward.com (backend on a1, compose project `fauward-prod`): up.
- fauward.com, app., admin., ship.: down, Vercel 402 "Payment required" (account blocked for billing). Do not redeploy to Vercel until Temitope fixes billing.

## Owner steps (approved 3 Dec 2026)
Exact steps: `docs/owner-steps-2026-12-03.md`.
- [ ] Daily backups: `bash scripts/prod-vm.sh backup`, then `bash scripts/prod-vm.sh install-cron`.
- [ ] Stripe webhook to `https://api.fauward.com/api/v1/payments/webhook/stripe`, with `charge.dispute.*`; new `whsec_` into `backend.env` as `STRIPE_WEBHOOK_SECRET`, then recreate backend.
- [ ] Delete the Railway project.
- [ ] Oracle Cloud Pay As You Go (Temitope pays; never triggered by an agent).

## Changes on 3 Dec
- `prodctl.sh restart` now recreates containers (`up -d --no-deps --no-build --force-recreate`). Plain `docker compose restart` never re-read `env/*.env`, so a changed secret would not have loaded. Reaches the VM with the next deploy.

## Watch
- a1 `/data` 89% full (10.4 GB free). 14 daily dumps must fit; check the first dump's size.
- Backups sit on the same VM as production: copy off-VM is a follow-up.
