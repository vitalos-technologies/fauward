# Owner steps approved on 3 December 2026

Temitope approved these four items on 3 December 2026 (Pulse note "Owner decision 3 Dec 2026: all Needs-you items approved"). Each is a step only Temitope can take: a login, a secret or a billing change. Run the shell commands from a checkout of this repo on your laptop. `scripts/prod-vm.sh` connects to the production VM (called a1 in Pulse) through the `oracle-vm` SSH alias.

## 1. Daily production backups

On 3 December a1's crontab had no backup line. `scripts/prod-vm.sh` and `deploy/oracle-prod/bin/prodctl.sh` are ready. `backup` runs `pg_dump` (in a throwaway `postgres:17-alpine` container) against `DIRECT_URL` from `backend.env` and keeps the last 14 dumps in `/data/fauward-prod/backups/`. `install-cron` adds one line to the VM user's crontab, which runs at 03:30 UTC and logs to `backups/backup.log`. It replaces any earlier backup line, so running it twice is safe.

Run these two commands, in this order:

```bash
bash scripts/prod-vm.sh backup
bash scripts/prod-vm.sh install-cron
```

- The first prints `backup: /data/fauward-prod/backups/fauward-<time>.dump (<size>)`. Only run the second once the first has worked.
- If `pg_dump` cannot connect, the direct Supabase host is probably IPv6-only. Set `DIRECT_URL` in `backend.env` (`bash scripts/prod-vm.sh edit-env backend.env`) to the Session pooler string (Supabase, Connect, Session pooler, port 5432), then run `backup` again.
- Check the cron line: `ssh oracle-vm 'crontab -l | grep prodctl'`.
- **Disk:** `/data` on a1 was 89% full on 3 December (10.4 GB free). Multiply the first dump's size by 14. If that comes to more than about 3 GB, tell the build lead and we will lower `KEEP_BACKUPS` or move the dumps off the VM.
- The dumps stay on the same VM as production, so they do not protect against losing the VM. Copying them off the VM is a follow-up.

## 2. Stripe webhook

The backend accepts Stripe events at `https://api.fauward.com/api/v1/payments/webhook/stripe` and checks each one against `STRIPE_WEBHOOK_SECRET`. Do this in **live mode**:

1. Sign in at dashboard.stripe.com and make sure the **Test mode** toggle is off.
2. Open **Developers**, then **Webhooks** (in the newer dashboard: **Workbench**, **Webhooks** tab).
3. Click **Add destination** (older dashboard: **Add endpoint**). Choose **Your account** as the event source.
4. Select these events. They are the ones the backend handles:
   - `checkout.session.completed`
   - `payment_intent.succeeded`, `payment_intent.payment_failed`
   - `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`
   - `invoice.paid`, `invoice.payment_failed`
   - `charge.dispute.created`, `charge.dispute.updated`, `charge.dispute.closed`
   - `payout.paid`, `payout.updated`
   - `radar.early_fraud_warning.created`, `review.opened`
5. Choose **Webhook endpoint** and enter the URL `https://api.fauward.com/api/v1/payments/webhook/stripe`. Name it "Fauward API (Oracle)". Create it.
6. On the new endpoint's page, click **Reveal** under **Signing secret** and copy it. It starts with `whsec_`.
7. Put it in production:
   ```bash
   bash scripts/prod-vm.sh edit-env backend.env
   ```
   Set the line `STRIPE_WEBHOOK_SECRET=whsec_...` (it already exists, empty, under `STRIPE_SECRET_KEY`). Save and exit.
8. Load it. `docker compose restart` does not re-read env files, so the backend has to be recreated. A VM whose `prodctl.sh` came from a deploy after 3 December 2026 does this with `bash scripts/prod-vm.sh restart backend`. Until the next deploy, use this one-liner:
   ```bash
   ssh oracle-vm 'R=/data/fauward-prod; c=$(cat $R/CURRENT); FAUWARD_PROD_ENV_DIR=$R/env RELEASE=$c RELEASE_REF=$(cat $R/releases/$c/.ref) RELEASE_TIME=$(cat $R/releases/$c/.time) docker compose -p fauward-prod --env-file $R/env/compose.env -f $R/releases/$c/deploy/oracle-prod/docker-compose.yml up -d --no-deps --no-build --force-recreate backend'
   ```
   Then `bash scripts/prod-vm.sh status` should show the backend healthy.
9. Back in Stripe, on the new endpoint, click **Send test event** (any of the events above). It should show **200**. A **400 Invalid webhook signature** means the secret in `backend.env` is wrong or the backend was not recreated.
10. Delete or disable the old endpoint that points at Railway, so Stripe stops retrying it.

Keep a copy of the new `whsec_` value in your password manager, as for the other `env/` files.

## 3. Delete the Railway project

Production has run on the Oracle VM since October 2026 and nothing calls Railway now.

1. Sign in at railway.com and open the Fauward project.
2. Check nothing there is still in use: the services should show no recent requests. The database is Supabase, not Railway.
3. Copy any variables you might still want into your password manager. Deletion cannot be undone.
4. Open the project's **Settings**, go to **Danger**, click **Delete project** and type the project name to confirm.
5. If that was the account's last project and you no longer need Railway, cancel the plan under **Account**, **Billing** so it stops charging.

## 4. Oracle Cloud Pay As You Go

This stops Oracle reclaiming the idle Always Free VM that hosts production. Always Free resources stay free on Pay As You Go; you are charged only for anything beyond the free limits. Oracle places a temporary verification hold on the card.

1. Sign in at cloud.oracle.com as the tenancy administrator.
2. Open the profile menu (top right), then **Tenancy**, or go to **Billing & Cost Management**, then **Upgrade and Manage Payment**.
3. Click **Upgrade your account**, choose **Pay As You Go**, and enter or confirm the payment card.
4. Oracle emails when the upgrade is done (usually within a few hours). The VM keeps running throughout.
5. Recommended: under **Billing & Cost Management**, **Budgets**, add a monthly budget of £5 with an email alert, so any charge beyond Always Free is visible straight away.
