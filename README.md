<h1 align="center">EventSphere · EventNest</h1>
<p align="center"><b>Event planning &amp; vendor marketplace · Next.js · TypeScript · Supabase</b></p>

A work-in-progress marketplace designed around an event workspace. Customers can plan an event, organize tasks, budgets and notes, discover vendors and exchange inquiries; vendors manage services, availability, quotations and reviews; administrators oversee moderation and verification.

## Status

**Under development — not a production service.** The repository remains private. Isolated routing and database regression tests cover selected security controls and atomic quotation acceptance. TypeScript and production builds have passed after resolving schema/API and design-token mismatches; current CI includes routing, database regression, type-check, lint, build and dependency checks. No live production deployment should be advertised until all gates, authenticated workflows and a dedicated staging database are verified.

## Architecture

```mermaid
flowchart LR
  C["Customer"] --> W["Next.js web app"]
  V["Vendor"] --> W
  A["Administrator"] --> W
  W --> R["Session and role checks"]
  R --> P[("Dedicated Supabase Postgres / RLS")]
  R --> S["Auth / Storage"]
  R --> E["Optional email"]
```

| Area | Repository path |
|---|---|
| Web interface and API | [apps/web](apps/web/) |
| Database migrations | [packages/database/migrations](packages/database/migrations/) |
| Isolated access-control tests | [packages/database/tests](packages/database/tests/) |
| Product requirements and architecture | [docs](docs/) |

## Run locally

Follow [web setup instructions](apps/web/README.md). Use Node 24 and the pnpm version pinned by the web package. Configure a **dedicated** Supabase project; never reuse an unrelated application's database or expose the service-role key to the client.

```bash
cd apps/web
pnpm install --frozen-lockfile
pnpm test
pnpm type-check
pnpm build
```

Run database regression checks separately:

```bash
cd packages/database/tests
npm ci
npm test
```

## Release gate

- Pass routing, migration/security, lint, type-check, dependency audit and production build tests.
- Test quotation creation, sending, withdrawal, duplicate acceptance and booking transaction boundaries on a dedicated Supabase database.
- Verify customer, vendor and administrator ownership and RLS boundaries.
- Test sign-up, confirmation, sign-in, password recovery, storage and email with synthetic accounts only.
- Verify mobile layouts, keyboard navigation and accessible forms.
- Establish request logging, error monitoring, rate limits, backup/restore and rollback procedures.
- Deploy only after all critical checks pass and an isolated free-tier database is available.

The product requirements document uses the name EventNest; the repository is named event-sphere. Planned features in the design documents are not verified implementation claims.
