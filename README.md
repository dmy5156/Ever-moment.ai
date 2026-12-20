# EverMoment

A Next.js invitation studio for India-based occasions. This is a development build. The three gallery examples contain fictional events. New projects start with empty personal fields.

## Local setup

Use Node 24, pnpm 10.34.10, PostgreSQL 17 or later, Redis 7 and Chromium. Linux development can use the bundled embedded PostgreSQL helper. Its current package is a beta and is for disposable local use only.

1. Run `pnpm install --frozen-lockfile`, then `node setup.mjs` once. It creates a private .env with new random secrets. Set CHROME to the Chromium executable. Keep BETTER_AUTH_URL identical to the browser origin, including port.
2. Run `docker compose up -d redis`. In a separate terminal run `node --env-file=.env local.mjs` or set DATABASE_URL to an existing empty development database.
3. Run `pnpm prisma generate` and `pnpm prisma migrate deploy`. Never point tests at a production database.
4. Run `pnpm dev` and `pnpm worker` in separate terminals. Visit http://localhost:3000. Development allows immediate sign-in. Production requires email verification through Resend with EMAIL_FROM and EMAIL_API_KEY. Configure a trusted origin and HTTPS before exposing the service.
5. Open a demo, register, create a wedding, enter each ceremony in IST, and save. Edit a card, review a suggestion and publish explicitly. Anyone with the unlisted link can see event facts and published photographs. Use Unpublish to revoke access. Keep the QR code private.

## Tests

- `pnpm test` uses PostgreSQL and local Sharp media. Leave R2 and payment keys blank. It creates disposable accounts and projects.
- With the development server and worker running, run `node tests/site.mjs`, `node tests/journey.mjs` and `pnpm exec tsx --env-file=.env tests/export.ts`. Set CHROME in the shell for browser tests outside /usr/bin/chromium.
- Run `pnpm exec tsc --noEmit` and `pnpm build`. CI provisions separate PostgreSQL and Redis services. Keep original migrations and add a forward migration for each schema change.

## Decisions

- The Next.js web app lives at the workspace root. Shared Zod contracts are under packages/domain. The worker uses the same Prisma client and contracts. The pnpm lockfile pins dependency resolution. Auth sessions come from Better Auth. Personal project access requires both ownership and an owner membership.
- Structured v1 designs combine event facts, per-page sections and per-event fixed canvas layers. A save writes a new immutable JSON version and replaces relational event projections under an optimistic revision check. Publishing selects an existing version in a transaction. A previous revision can be selected from Manage project. Deleting a project soft-deletes and revokes the public link.
- Trusted JSX, original SVG and CSS motion render websites. React Konva composes 1080 × 1620 invitations. Guest pages exclude card layers and hidden story text. Local exports reflect the current editor. Worker exports target saved revisions and use short-lived access tied to a pending job. RENDER_SECRET must match across web and worker processes.
- Uploaded JPEG, PNG and WebP photos are decoded, rotated and re-encoded as WebP without original metadata. The development filesystem fallback lives outside public files. Production requires a private R2 bucket and the four R2 settings in .env.example. Avoid public bucket URLs. The same page photo is available to its card.
- The assistant accepts three tones. The deterministic mock returns one typed operation. The host reviews it before updating the selected page. No LLM, uploaded photo processing by AI, external model inference, arbitrary code or paid generation is enabled. Each workspace gets ten test credits. Pending PostgreSQL rows are the durable queue source. Idempotent settlement and refund records protect retries.

## Operations and launch limits

Private mode rotates the URL. Issue a seven-day bearer link in Access. The browser exchanges its fragment for an HTTP-only cookie. Forwarding the private link also forwards access. Changing visibility, unpublishing, or publishing any version revokes earlier grants. The restriction applies to the whole package. Release times are checked on the server. For a Valentine's series select Romance, fill the start time, add eight pages and review each date before publishing.

Razorpay is test-only. The CSV export example uses a server-owned ₹49 INR test price. Basic publication is free. Configure only sandbox credentials, subscribe the test webhook at /api/v1/webhook, and review provider-specific refund event fixtures before enabling any checkout. The handler expects payment.captured and payment.refunded with a payment entity. Reconcile stuck creating orders by receipt with the provider before retrying. Partial refunds, disputes, tax, receipt email and production enablement are outstanding.

If Redis fails, restore it and restart the worker. Queued rows are scanned again. Review failed jobs before resetting status. The rendering worker needs Chromium, a matching RENDER_SECRET, and HTTP access to the configured web origin. The production process must run unprivileged with browser sandbox support. Output remains in PostgreSQL. Set retention policies and implement cleanup before hosting real customer files. Revoke links on suspected disclosure. Restore the database and private bucket together from a verified backup for disaster recovery. For application rollback keep the prior build and schema-compatible migrations. Never reset a customer database.

This build has no live AI integration or real-provider cost measurements. The kit gates those on provider configuration. The assistant does not generate artwork. Production email, remote R2 and Razorpay require external qualification. Other outstanding work includes full multilingual copy, collaboration roles, a moderated guestbook, admin template lifecycle, reporting, automated media cleanup, persistent observability, load and physical-device tests, backup drills, compliance and pilot validation. Marketplace and payouts are deferred pending that validation. Do not put this build into production.
