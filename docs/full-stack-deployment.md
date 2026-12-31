# Full-stack deployment and verification

The Next.js application is independent of the browser-only demo. Deploy the former from `apps/web` to a new Vercel project, keeping `demo` and other portfolio products unchanged.

## Dedicated database and services

The reference backend uses Supabase Auth, a PostgreSQL database exposed through PostgREST, Storage and Realtime. Do not apply these migrations to any unrelated project. In particular, never use another project's service-role key or run them in its public schema.

1. Provision a dedicated Supabase-compatible backend on a free plan. If choosing a different provider, adapt and independently test identity, sessions, API authorization, storage and messages before using it publicly.
2. Apply `packages/database/migrations/00001_initial_schema.sql` through `00006_supabase_storage.sql` in filename order on an empty isolated instance. Migration 00006 configures the public vendor portfolio bucket and per-vendor upload/delete policies when the Supabase Storage schema is present. It does not grant access to other buckets.
3. Configure the dedicated Auth provider's site URL and callback allowlist to the actual deployment URL and `/auth/callback`. Set up an authorized email sender and configure Google OAuth only if its credentials and redirect URIs have been verified.
4. Add the values from `apps/web/.env.example` to Vercel. Store secrets as sensitive environment variables, never in source or README files. The build-time placeholder used in CI does not connect to a hosted project.
5. Select `apps/web` as root, Next.js framework, install using the pinned pnpm lock file, and run `pnpm build`. Start with a preview. Keep it separate from the static demo.
6. Run real hosted tests with deliberately fictional accounts and records: customer registration/verification/sign-in, event, task, budget, notes, vendor account/profile, inquiry and conversation, draft quotation, send, accept, booking, complete, review and admin moderation. Verify portfolio upload, callback, reset-password, cross-role access and mobile views. Promote only if the actual backend tests pass.

## Verification commands

```bash
cd apps/web
corepack enable
pnpm install --frozen-lockfile
pnpm type-check
pnpm lint
pnpm test
pnpm build

cd ../../packages/database/tests
npm ci
npm test
```

The isolated PGlite regression exercises the actual SQL migrations with Postgres roles, simulated authenticated identities, RLS, atomic inquiry creation and quotation acceptance, duplicate acceptance, booking status transitions, and verified reviews. It does not validate a hosted Auth service or Storage policy enforcement. The test explicitly does not touch another product's database.

The public-browser script in `apps/web/tests/public-browser.py` verifies actual production-built public screens, responsive widths, password visibility and authorization redirects, not real remote signup or logged-in workflows.

## Operations and release limitations

- Use a separate Vercel deployment and a separate provider project; don't reconfigure the existing portfolio demo or other projects.
- Free infrastructure has resource and retention limits. Do not promise permanent storage, paid SLAs, real commercial transactions or email delivery without independently verifying the provider.
- Keep migrations append-only. Export fictional sample data and take a provider-supported backup before altering an existing schema.
- Roll back frontend changes to the previous validated Vercel deployment. Database changes require a tested forward corrective migration or restore to a dedicated recovery database.
- Check deployment logs, Auth logs and database advisor findings during rollout. No credentials should be included in logs.
