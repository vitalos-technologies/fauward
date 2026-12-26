---
name: verify
description: Prove that a change works by using it, not only by its unit tests. Use before you call any change done, commit it, mark a pull request ready or tell someone it's fixed; also when asked to check, try out, test end to end or take screenshots.
---

# Verify

Tests say the code does what you wrote. This says it does what was asked. Do it after the last edit, on the thing itself.

1. **Say what would prove it**, in one line, before you run anything. Take it from the request, not from your diff.
2. **Start the app on the demo company** (Harbourline Logistics; no accounts or keys needed), with Node 24 and `uv`:

   ```bash
   npm ci
   docker compose up -d postgres redis              # in a cloud session; on the laptop: bash scripts/vm-slot.sh setup
   .claude/skills/verify/sample-db.sh               # the tables, the company, a member of staff; prints the sign-in
   (set -a; . look/backend.env; npm run dev --workspace=apps/backend)   # in the background: localhost:3001/health
   npm run dev --workspace=apps/tenant-portal       # in the background: localhost:3000
   npm run dev --workspace=apps/super-admin         # in the background: localhost:5173, our own staff's console
   ```

   Always start the API with `look/backend.env`: it switches off e-mail, texts, payments and every other outside service.
   In a VM slot, give the script that slot's `DATABASE_URL` and `REDIS_URL`. The migrations alone don't build an empty
   database, so use the script, not `prisma migrate`.
3. **Use the part you changed:**

   | You changed | Do this |
   | --- | --- |
   | The tenant portal | `node .claude/skills/verify/look.mjs / /shipments --as amelia.hart`, again with `--phone`, and as `priya.shah` (finance) or `tom.reilly` (staff). A 403 in their list is a page asking for what that role may not have; the dashboard and the shipments page did so before your change |
   | The staff console | `node .claude/skills/verify/look.mjs / /platform/tenants --as console`; it does the second sign-in step itself |
   | The public site | `npm run dev --workspace=apps/frontend`, then `look.mjs / /pricing --base http://localhost:5000` |
   | The API | the same request with `curl`, as the right role, as a lesser role and as another company: the last two must be refused |
   | An e-mail | `docker compose up -d mailhog`, put `SMTP_URL=smtp://localhost:1025` in `look/backend.env`, restart the API, cause the e-mail and read it at `localhost:8025` |
   | The driver's app | `VITE_API_BASE_URL=http://localhost:3001 npm run dev --workspace=fauward-go`, sign in by hand as `kwame.asante@harbourline.example`. `look.mjs` can't: a reload signs the driver out here |
   | The Python services | in `services/python-services`: `uv run --no-project --python 3.12 --with-requirements requirements.txt --with greenlet pytest tests -q --continue-on-collection-errors`; compare with the same run on `master`, which isn't all green. The route optimiser: the same in its folder, without `--with greenlet` |
   | A migration | make the sample database on `master`, then on your branch run its SQL (`npx prisma db execute --url "$DATABASE_URL" --file <migration.sql>`) and open the pages that use it |
   | A workflow | a pull request that touches it runs it; read the job's log to the end, not its tick |
   | A click, a form, a sign-in | write it as a test beside the code, or in `apps/super-admin/e2e`, so the check stays |

   `look.mjs` fails on an error page, an error in the console, a missing file or a page that scrolls sideways. Relay's chat
   needs Supabase, so its answer is 502 here and doesn't count. Without Chromium: `npx playwright install chromium`.
4. **Try to break it once:** the empty case, a very long name, a slow or failed request, another role, another company, midnight,
   a second run.
5. **Compare with step 1.** Look at the picture or the output yourself. A clean exit isn't proof, and neither is a page you
   didn't open: "You don't have access" is a clean page too.
6. **If it's wrong,** fix it and start again at step 3.

Write in the pull request what you ran and what you saw, and name what you couldn't check here and who can. Never check on
live data or with a live key.
