<h1 align="center">Event Sphere</h1>

<p align="center"><b>Event planning · Vendor discovery · Budget and task coordination</b><br/>Manage the moving parts of an event from a focused planning workspace.</p>

<p align="center">
<a href="https://event-sphere-delta-wheat.vercel.app/"><img src="https://img.shields.io/badge/Live_Demo-4F46E5?style=flat-square&logo=vercel&logoColor=white" alt="Live demo"/></a>
<a href="https://github.com/shayantanghosh-dev/event-sphere/actions/workflows/demo-verification.yml"><img src="https://github.com/shayantanghosh-dev/event-sphere/actions/workflows/demo-verification.yml/badge.svg?branch=master" alt="Demo verification"/></a>
<a href="https://nextjs.org/docs"><img src="https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js"/></a>
<a href="https://www.typescriptlang.org/docs/"><img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript"/></a>
<a href="https://supabase.com/docs"><img src="https://img.shields.io/badge/Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=black" alt="Supabase"/></a>
<a href="https://www.postgresql.org/docs/"><img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL"/></a>
<a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript"><img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black" alt="JavaScript"/></a>
</p>

<p align="center"><a href="#try-the-workspace">Live workspace</a> · <a href="#capabilities">Capabilities</a> · <a href="#architecture">Architecture</a> · <a href="#local-development">Setup</a> · <a href="#verification">Verification</a></p>

[![Event Sphere planning workspace overview](docs/screenshots/overview.jpg)](https://event-sphere-delta-wheat.vercel.app/)

<sub>Actual Chromium screenshot from demo verification, 31 December 2026.</sub>

## Overview

Event Sphere is an event-planning and vendor marketplace application. Its Next.js monorepo models customer, vendor and administrator roles, event workspaces, inquiries, quotations, conversations and vendor profiles with PostgreSQL and Supabase Auth. The existing full-stack source uses the earlier EventNest product name in some screens.

The public **free-tier portfolio demo** is a separately deployed, browser-only planning workspace. It has real interactive functionality with fictional data; it does not require credentials or connect to the production database, send inquiries, or accept payments. This separation protects existing Supabase projects and keeps the initial frontend fast.

## Try the workspace

1. Open the [public workspace](https://event-sphere-delta-wheat.vercel.app/).
2. Browse the sample reception overview, complete or add tasks, adjust the budget, shortlist vendors and simulate an inquiry.
3. Add a planning note and reload to see local persistence. Use **Reset sample** to clear your own demo changes.

## Capabilities

| Module | Public demo | Full-stack source |
|---|---|---|
| Event overview | Live sample metrics and progress | Customer event creation and workspace |
| Tasks and notes | Create, complete, remove, persist locally | Event-scoped database API |
| Budget | Add/remove estimated costs and adjust limit | Budget item API and workspace counters |
| Vendor directory | Search/category filters, shortlist, simulated inquiry | Search and vendor profile, services, packages |
| Accounts | No credentials in the demo | Supabase Auth, customer/vendor/admin routing |
| Collaboration | Simulated inquiry only | Inquiries, quotations and conversations |
| Administration | Not exposed | Vendor, user, review and category management |

The public demo uses fictional vendors, prices and events. All changes stay in browser storage. No verified marketplace network, booking or payment service is claimed.

## Architecture

```mermaid
flowchart LR
  V[Portfolio visitor] --> D[Static Vercel workspace]
  D --> L[Local browser state]
  C[Full-stack client] --> N[Next.js API and server actions]
  N --> A[Supabase Auth]
  N --> P[(PostgreSQL with RLS)]
```

| Path | Purpose |
|---|---|
| `demo/` | Public isolated workspace |
| `demo-tests/` | Model and browser regression tests |
| `apps/web/` | Next.js customer, vendor, admin and API routes |
| `packages/database/migrations/` | Versioned schema, role and workspace constraints |
| `docs/` | Product requirements, API, architecture and user flows |

Detailed source documents: [PRD](docs/01-PRD.md) · [System architecture](docs/02-system-architecture.md) · [Database architecture](docs/03-database-architecture.md) · [API specifications](docs/05-api-specifications.md).

## Local development

For the public demo, no package install or secrets are needed:

```bash
python -m http.server 8080 --directory demo
node --test demo-tests/model.test.mjs
```

For the full stack, provision a **dedicated** Supabase project (never reuse another product's database), apply the four migrations in order to an empty disposable database first, configure `apps/web/.env.example` via an ignored local env file, and run from `apps/web`:

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

The service-role key stays server-only. Configure Auth callbacks and email in the dedicated project. The full-stack deployment is not provisioned yet; actual email, production RLS, vendor mutations and admin workflow verification require that infrastructure. The existing full-stack source is not release-ready: its local Node 24 check on 31 December 2026 passed the three authentication-routing tests, but TypeScript reported 83 errors and ESLint reported 121 errors. The main unresolved issues are schema mismatches for reviews, vendor portfolios, quotation states, budgets and notes. Do not deploy the server application by ignoring type or lint errors. The isolated static portfolio deployment does not execute these routes. Do not use real event or customer data in public demos.

## Verification

[Demo verification CI](https://github.com/shayantanghosh-dev/event-sphere/actions/workflows/demo-verification.yml) checks the sample model, input validation, task/budget totals, vendor filters, all five demo views at 1440/768/390/320 px, task creation, budget changes, shortlist and simulated inquiries, notes, persistence and reset. Screenshot artifacts are generated from the actual browser run.

The SQL migrations include protections against self-modification of account roles and mismatched event/workspace references. Database tests under `packages/database/tests/` require an isolated database. Hosted account, cross-role, migration, and production recovery exercises are not claimed as verified by the static demo CI.

---

<p align="center"><sub>Built by <a href="https://github.com/shayantanghosh-dev">Shayantan Ghosh</a></sub></p>
