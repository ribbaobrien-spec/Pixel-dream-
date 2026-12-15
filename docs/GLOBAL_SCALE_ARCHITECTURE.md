# Global-scale foundation

This branch begins the infrastructure foundation for a global Pixel Dream product while leaving the current GitHub Pages frontend and deployed Cloudflare Worker untouched.

## Current production constraints observed

- The frontend is a static GitHub Pages app.
- Image generation is a synchronous browser-to-Worker request.
- The Worker returns a PNG directly and uses the server-side `OPENAI_API_KEY` secret.
- Turnstile is validated by the Worker for generation and public posting.
- The company exchange and ideas board share one KV binding and each currently cap listing reads/writes at 500 records.
- The creator library is browser-local IndexedDB; it is not cloud storage or account sync.
- The existing product roadmap explicitly says accounts, public marketplace checkout and payouts are not enabled.

Do not claim million-user readiness until the operational controls and capacity tests below are complete. "Designed for millions" is a target architecture, not a present capacity guarantee.

## Target architecture

```text
Browser / PWA (GitHub Pages initially)
  |-- static assets via CDN
  |-- authenticated API requests (short-lived identity token)
  v
Cloudflare Worker API
  |-- authentication + authorization on every private operation
  |-- request validation, Turnstile/abuse controls, per-user quotas
  |-- idempotency keys and job status API
  |-- D1: users, asset metadata, generation jobs, usage ledger
  |-- Queue: asynchronous image/video jobs with bounded retries
  |-- R2: private original assets and generated outputs
  |-- KV: cache/configuration only; never authoritative balances or orders
  v
Queue consumer Worker
  |-- provider calls using server-side secrets
  |-- persist output to private R2
  |-- update job/asset/usage records
  |-- dead-letter handling and operational alerts
```

## Foundation migration

`migrations/0001_global_scale_foundation.sql` defines the first D1 schema for:
- users linked to an external identity provider subject (no password storage);
- private asset metadata with user ownership and soft deletion;
- idempotent generation jobs and queue lifecycle state;
- an append-only usage-credit ledger with unique idempotency keys.

The migration is a proposal only. It has not been applied to any Cloudflare database and does not alter the live Worker.

## Rollout sequence

### 0. Safety baseline
- Keep current GitHub Pages experience, existing Worker routes, Turnstile checks, KV namespace and secret names working.
- Work on a feature branch and deploy no Worker changes until bindings and rollback are confirmed.
- Add automated checks for existing generation, trades and ideas behavior before changing their implementation.

### 1. Identity and authorization
- Select a supported identity provider and configure its issuer/audience.
- Verify signed tokens in the Worker; derive user ID from verified claims, never from a client-supplied user ID.
- Add account export/deletion, session expiry, abuse controls and privacy disclosures.
- Do not create a home-grown password system.

### 2. Private cloud library
- Create a private R2 bucket and D1 database.
- Store objects under server-generated, non-guessable keys.
- Authorize every asset read/write against the authenticated owner.
- Use short-lived signed download URLs or authenticated streaming; do not make the bucket public.
- Add upload size/type checks, quotas, lifecycle cleanup and migration/export paths for existing local IndexedDB assets.

### 3. Asynchronous generation
- Add a Cloudflare Queue producer/consumer and a job status API.
- Accept an idempotency key; prevent duplicate billing/credits on retries.
- Apply per-user and global concurrency limits before provider calls.
- Use bounded exponential backoff, retry only transient errors, and route exhausted jobs to a dead-letter queue.
- Persist generated output to R2, then update D1 job/asset/usage records.
- Preserve the current synchronous `POST /generate` route until the new flow passes parity tests; migrate clients behind a feature flag.

### 4. Usage, plans and cost protection
- Treat D1 ledger entries as the authoritative usage record.
- Enforce quotas and reservation/settlement atomically before and after provider calls.
- Add per-user, per-IP and global spend/concurrency controls, provider timeouts, maximum prompt/output sizes, and emergency kill switches.
- Add dashboards and alerts for queue age, failure rate, provider latency, cost per successful image and storage growth.

### 5. Marketplace and payments
- Keep checkout disabled until authenticated ownership, product delivery, order records, signed provider webhooks, refunds/disputes and entitlement checks are implemented.
- Never trust browser payment success or store card/mobile-money credentials.
- Use a provider with verified Kenya and international support; credentials remain Worker secrets.

### 6. Progressive release
- Deploy infrastructure separately from application code.
- Run migrations in staging, seed test accounts, test backup/restore and verify rollback.
- Shadow-read or dual-write only where consistency is explicitly designed; avoid unbounded duplicate provider calls.
- Enable features for internal accounts, then a small cohort, then progressively expand.
- Keep a kill switch to return generation to the existing route.

## Required production gates

- Unit/integration tests cover authentication, ownership isolation, idempotency, queue retries, quota enforcement and existing public endpoints.
- Load tests model bursty traffic and sustained concurrency; establish measured SLOs before publishing capacity claims.
- Security review covers IDOR, token validation, CORS/CSRF, upload abuse, prompt abuse, secrets, signed URL expiry and data deletion.
- Operational readiness includes alerts, runbooks, backups/restore drills, provider spending caps and a tested rollback.
- Verify Cloudflare plan quotas and costs against expected peak traffic before launch.

## Not done by this branch

No Cloudflare resources have been created; no D1 migration has been applied; no Queue or R2 binding exists by virtue of this documentation; no identity provider has been selected; no production Worker or GitHub Pages deployment has been triggered. Existing API secrets are not read or changed.
