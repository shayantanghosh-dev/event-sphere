# Event Sphere (EventNest web application)

Event planning, vendor discovery, inquiries, event workspaces and role-based dashboards.

## Local development

Use Node.js 24 and pnpm 11.25.0. From `apps/web`, run `pnpm install --frozen-lockfile` and copy `.env.example` to `.env.local`. Configure a dedicated Supabase project and the exact app URL. Apply the SQL migrations in order from `packages/database/migrations`: 00001 through 00004. Do not reuse an unrelated application's database.

In Supabase Authentication → URL Configuration, set the site's exact origin and allow the corresponding `/auth/callback` and `/auth/callback?next=/reset-password` URLs. Configure Google OAuth only if using an owned client; configure a verified sender in Resend only if sending transactional email. Ordinary signup can create customer and vendor accounts, not administrators. Provision an administrator through the authenticated database administrator, not through self-signup. Existing databases should review any previous administrator account grants before applying migration 00003. Migration 00004 rejects inconsistent task, note or budget workspace references; if an existing database contains mismatches, investigate and correct them before applying rather than deleting data.

Run:

```sh
pnpm test
pnpm type-check
pnpm build
pnpm dev
```

## Database security regression tests

From `packages/database/tests`, run `npm ci` followed by `npm test`. The fixture creates a disposable embedded PostgreSQL database and a minimal synthetic Auth schema, applies the real migrations, and tests signup, profile roles, owner updates, admin moderation, vendor verification and workspace integrity. It does not touch any connected Supabase database.

## Deployment status

**Not production-ready yet.** The security migration and routing tests are verified, and the dependency install and database relationship types have been repaired. The existing application still has unresolved TypeScript errors and SQL/API naming mismatches in the budget, messaging, review, portfolio, inquiry and quotation workflows. Do not use `ignoreBuildErrors`, disable RLS, or deploy a partly working marketplace to the public.

Once type checking and a production build pass, test against a separate staging Supabase project with synthetic customers, vendors and administrator accounts. Verify every workflow, role/RLS boundary, recovery emails, storage buckets/policies, moderation and data retention. Then deploy `apps/web` as a Next.js project on Vercel with the required environment variables and narrowly scoped server-side credentials. Keep the repository private unless the owner chooses otherwise.
