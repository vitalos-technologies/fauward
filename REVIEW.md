# What a review looks for

The standard for every code review here: the automatic one on each pull request (`.github/workflows/claude-review.yml`), one
session checking another's, and `/code-review`. `CLAUDE.md` and `.claude/rules/` have the project's rules; this page says
which breaches count.

## Report

Real defects only, each with the input or state that breaks it:

- **One business seeing another's data:** a query, cache, queue job, socket room or file path without its `tenantId`, or a tenant
  taken from what the browser sends instead of the signed-in user. Raw SQL and scripts skip the Prisma middleware: look there
  twice. Always P1.
- **Who may do what:** a route without `authenticate`, a role, plan or `platform` permission check; a check made only in the
  page; a staff action without its reason, its second step or its audit row.
- **The audit chain:** an entry changed, removed or written outside the locked append.
- **Security:** a secret in code, a log or an answer; a field that must be encrypted stored as text; injection (SQL, shell, a
  template, a workflow expression pasted into a script); a customer's text or address put into HTML, a PDF or a request without
  a check; a webhook whose signature isn't verified.
- **Shipments:** a status change that skips the allowed steps, or a tracking page that shows a private event or address.
- **Money:** an amount held as a float, or added across currencies; an invoice changed after it's issued or a number used twice;
  a charge, refund or usage count taken twice when a job is repeated; a plan's limit passed by.
- **Jobs and messages:** one that sends twice when it's retried, or fails without anyone knowing; sample data that can
  reach a real address.
- **The driver's app:** work done offline that is lost, or sent twice, when the phone is back online.
- **Words people read:** copy that promises what the code does not do (plans, limits, prices, delivery times).
- **Tests:** one that would not catch the bug the change fixes, or that depends on the time of day, on the order of the
  tests, or on another test's data.
- **Live database changes:** a migration that is not safe on a live table, that grants more than it says, or that the code
  already deployed cannot run beside. Prisma, Relay's SQL and the Python services each make tables: a change to one must fit
  the others.

Not style, naming, praise or a retelling of the diff. A finding you cannot give a failing case for is a question.
This repository is public. If a change shows a hole that is open on the live site today, say only that there is one and that
the owner has to be told in private.

## Severity

- **P1**, must be fixed before the merge: a wrong result, lost data, a security gap, or a broken rule above.
- **P2**, should be fixed: real, but limited in reach.

## Not reviewed

Made by a tool, checked by its own test, or for reference only. The review lists what it left out.

- `**/package-lock.json`
- `.turbo/**`
- `apps/backend/.storage/**`
- `attached_assets/**`
- `supabase_init.sql`
- `**/__snapshots__/**`
- `**/*.svg`
- `**/*.csv`
