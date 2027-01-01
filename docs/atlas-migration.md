# Atlas migration

This branch is an isolated migration of the original Next.js application to MongoDB Atlas. The static portfolio demo and the previous Supabase/PostgreSQL implementation are preserved. Do not connect another product's database.

## Backend design

- Use the official MongoDB Node driver, with a small reusable connection pool suitable for modest free-tier serverless traffic.
- Server-side query gateway preserves the original application's route contracts; no browser database credentials or generic public query endpoint.
- Scoped customer/vendor/admin permissions, account status checks, hashes for passwords and session/recovery codes, expiring HTTP-only sessions.
- Versioned index creation and category seeding in an empty dedicated database. The PostgreSQL migrations remain available for rollback; there is no existing Event Sphere production dataset to copy.
- MongoDB transactions replace inquiry, quotation, booking and workspace trigger behavior. Reference collections remain for independently growing tasks, messages and bookings.
- Polling replaces the Supabase realtime subscription; portfolio images are restricted to JPEG, PNG and WebP up to 2 MB, instead of unlimited media or externally managed storage.
- Portfolio registration does not verify email ownership. Users must use fictional data and save their private one-time recovery code; email delivery and Google OAuth require separate integration.
- This is a modest recruiter demo, not a payment service. No production client data should be entered.

## Runtime setup

Use the separate Event Sphere Atlas free project and the separate Vercel project `event-sphere-fullstack`. Grant a dedicated user only read/write on database `event_sphere`, and configure approved network access. Use encrypted/sensitive project variables; never commit the connection string.

Set `EVENT_SPHERE_BACKEND=atlas`, `NEXT_PUBLIC_EVENT_SPHERE_BACKEND=atlas`, `MONGODB_URI`, and the actual `NEXT_PUBLIC_APP_URL`. Install and build in `apps/web`.

## Verification gate

The Atlas CI workflow uses a disposable local MongoDB replica set, not the connected Atlas production cluster. It covers account creation and login, recovery, event and task creation, workspace totals, vendor onboarding, favorites, inquiries, messages, quotations, acceptance, duplicate booking, booking completion, reviews, role denial and mobile route access. Do not advertise this backend as deployed until CI passes and the hosted application has been tested.

## Rollback

Keep the existing static demo and original master deployment unchanged until all acceptance checks pass. Roll back the new Vercel deployment independently, without changing the other project's settings, and retain the migration branch and prior commit history.
