# Global-scale foundation

This branch begins the global Pixel Dream expansion without changing the deployed frontend or Cloudflare Worker.

## Current production constraints
- The frontend is a static GitHub Pages app.
- Image generation currently uses a synchronous browser-to-Worker request.
- The Worker returns a PNG directly and keeps the OpenAI key server-side.
- Turnstile is validated for image generation and public posting.
- Company exchange and ideas use a shared KV binding with 500-record limits.
- The creator library uses browser-local IndexedDB; it is not cloud storage or account sync.
- Accounts, public marketplace checkout and payouts are not enabled.

A million-user target is an architecture goal, not a current capacity guarantee.

## Target architecture
```text
Browser / PWA
  -> Cloudflare Worker API (verified identity, authorization, validation, quotas)
       -> D1: user profiles, asset metadata, jobs, usage ledger
       -> Queues: asynchronous image/video jobs, bounded retries, dead-letter handling
       -> R2: private originals and generated assets
       -> KV: cache/configuration only, not balances or authoritative records
  -> Queue consumer Worker -> provider APIs using server-side secrets -> private R2
```

## Existing D1 schema draft
`migrations/0001_global_scale_foundation.sql` defines:
- users linked to an external identity-provider subject (no password storage);
- private asset metadata with ownership and soft deletion;
- idempotent generation jobs and lifecycle state;
- an append-only usage-credit ledger with unique idempotency keys.

The SQL file is a proposal only. It has not been applied to a Cloudflare database.

## Rollout sequence

### 1. Identity and authorization
Select an identity provider; verify signed tokens (issuer, audience, expiry) in the Worker. Derive user identity only from verified claims. Enforce ownership on every private operation. Add account export/deletion and session expiry. Do not build a home-grown password system.

### 2. Private cloud library
Create a private R2 bucket and D1 database in staging. Use server-generated object keys, owner checks, short-lived signed downloads or authenticated streaming, upload size/type validation, per-user quotas, lifecycle cleanup and local-library export/import. Never make the bucket public.

### 3. Asynchronous generation
Add a Queue producer/consumer and job-status API. Require idempotency keys to prevent duplicate work or billing on retries. Apply per-user/global concurrency limits, bounded exponential backoff, transient-error-only retries and dead-letter handling. Store outputs in R2 and update D1 records. Keep the existing synchronous `POST /generate` route until parity tests pass; migrate clients behind a feature flag.

### 4. Usage and cost controls
Use D1 ledger records as the authoritative usage record. Reserve and settle usage idempotently. Enforce per-user, per-IP and global spend/concurrency controls, timeouts, prompt/output limits and emergency kill switches. Monitor queue age, error rate, provider latency, cost per successful generation and storage growth.

### 5. Marketplace and payments
Keep checkout disabled until authenticated asset ownership, server-owned product/order records, signed payment webhooks, entitlement checks, refunds/disputes and customer support are ready. Never trust browser payment success or store card/mobile-money credentials. Keep provider credentials in Worker secrets.

### 6. Progressive release
Deploy infrastructure separately from application code. Apply migrations only in staging first. Test backup/restore, rollback, account isolation, abuse controls and peak/burst load. Release internally, then to a small cohort, then expand gradually. Keep a kill switch to return generation to the existing route.

## Production release gates
- Automated regression tests for existing generation, trades and ideas endpoints.
- Integration tests for authentication, ownership isolation, idempotency, retries and quota enforcement.
- Load tests for burst and sustained traffic; publish capacity claims only after measured results.
- Security review for IDOR, token validation, CORS/CSRF, upload abuse, secrets, signed URL expiry and deletion.
- Monitoring, alerts, runbooks, backup/restore drills, provider spending caps and tested rollback.
- Verify Cloudflare plan quotas and expected costs before launch.

## Not included in this change
No Cloudflare resources are created; no migration is applied; no Queue/R2/D1 binding is configured; no identity provider is selected; no Worker or GitHub Pages deployment is triggered. Existing secrets and production routes remain untouched.
