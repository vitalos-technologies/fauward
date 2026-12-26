#!/usr/bin/env bash
# Builds the whole database from empty, fills it with the demo company (Harbourline Logistics) and a member of our own
# staff, and writes look/backend.env with made-up settings for the API. Run it from the root after `npm ci`; run it again to
# get fresh data (drivers count as live for about 15 minutes after it).
# Three things make the tables, so three things run here: the Prisma schema, Relay's SQL and the Python services.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
export DATABASE_URL=${DATABASE_URL:-postgresql://postgres:postgres@localhost:5432/fauward_dev}
export DIRECT_URL=$DATABASE_URL SUPABASE_DB_URL=$DATABASE_URL
[[ $DATABASE_URL =~ @(localhost|127\.0\.0\.1):[0-9]+/ ]] || { echo "this is for a database on this machine only" >&2; exit 1; }
password=${SHOWCASE_PASSWORD:-Showcase2026!}
backend() { npm run --silent --workspace=apps/backend "$@"; }
sql() { npx prisma db execute --url "$DATABASE_URL" "$@"; }

npm run --silent prisma:generate --workspace=apps/backend >/dev/null
npx turbo run build --filter='@fauward/backend^...' --filter='@fauward/tenant-portal^...' --filter='@fauward/super-admin^...' --output-logs=errors-only
if ! sql --stdin <<<'select 1 from public.tenants limit 1' >/dev/null 2>&1; then
  # what Supabase has by itself and a plain Postgres doesn't
  sql --stdin <<'SQL'
create schema if not exists auth;
create or replace function auth.jwt() returns jsonb language sql as $$ select '{}'::jsonb $$;
create role anon; create role authenticated; create role service_role;
create publication supabase_realtime;
SQL
  npx prisma db push --skip-generate --schema=apps/backend/prisma/schema.prisma
  sql --file supabase/migrations/20260426150000_relay.sql
  sql --file apps/backend/prisma/migrations/0017_relay_approval_fields/migration.sql
  (
    cd services/python-services
    tools=(uvx -q --python 3.12 --with asyncpg --with 'SQLAlchemy[asyncio]>=2' --with pydantic-settings --from alembic)
    "${tools[@]}" python -c 'import asyncio, db; asyncio.run(db.connect_db())'
    "${tools[@]}" alembic upgrade head
  )
  PLATFORM_ADMIN_BOOTSTRAP_EMAIL=console@harbourline.example PLATFORM_ADMIN_BOOTSTRAP_PASSWORD=$password backend platform:admin:create >/dev/null
  (cd apps/backend && npx tsx src/scripts/backfills/0039a-legacy-role-assignments.ts >/dev/null)
fi
SHOWCASE_PASSWORD=$password backend showcase:seed -- --reset

mkdir -p look
cat > look/backend.env <<ENV
NODE_ENV=development
DATABASE_URL=$DATABASE_URL
SUPABASE_DB_URL=$DATABASE_URL
SUPABASE_DIRECT_URL=$DATABASE_URL
REDIS_URL=${REDIS_URL:-redis://localhost:6379}
JWT_ACCESS_SECRET=local-only-access-secret
JWT_REFRESH_SECRET=local-only-refresh-secret
FIELD_ENCRYPTION_KEYS='{"local":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="}'
FIELD_ENCRYPTION_ACTIVE_KEY_ID=local
VERCEL_API_TOKEN=none
VERCEL_PORTAL_PROJECT_ID=none
VERCEL_API_BASE=http://localhost:9
# empty on purpose: nothing real is called, whatever an .env file on this machine says
SENDGRID_API_KEY=
SMTP_URL=
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
STRIPE_SECRET_KEY=
STRIPE_API_KEY=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
DEEPSEEK_API_KEY=
ENV
echo "Staff console: console@harbourline.example, same password. API settings: look/backend.env"
