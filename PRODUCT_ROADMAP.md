# Pixel Dream — Million-Dollar Product Roadmap

_Last updated: 2 December 2026_

## The ambition

Build Pixel Dream into a global AI creative business. A million-dollar outcome is an ambition, not a guarantee. The route is to solve a repeated, valuable problem for a clearly defined customer, earn recurring revenue, and expand only after customers are returning and paying.

## Product strategy: start with one strong wedge

**Positioning:** Pixel Dream is an AI content studio for small businesses, creators, and online sellers.

Do not try to launch an entire "AI universe" at once. Win one recurring use case first:

> Turn a business idea, product photo, or short brief into a consistent set of ready-to-publish brand and marketing visuals.

### Initial paid workflow

1. Choose a business type and enter the business name, audience, and campaign goal.
2. Generate a logo direction and a small brand kit (colours, typography suggestions, visual style).
3. Create social posts, promotional graphics, product backgrounds, and campaign variations that follow that style.
4. Download assets in useful formats and sizes.
5. Reuse the saved brand profile for the next campaign.

The current wallpaper and logo generator can remain as the entry point. The company exchange and public idea board are secondary experiments; do not let them distract from proving demand for the core paid studio.

## Who to serve first

Start with one reachable segment in Kenya—small retailers, beauty businesses, restaurants, online sellers, and solo creators. Interview 15–20 potential customers before building the full workflow. Find out what they currently pay for design, how often they need content, what slows them down, and what result they would pay to get faster.

After the workflow is useful and retention is demonstrated locally, adapt onboarding, payment methods, support, and templates for international customers.

## Monetisation to test

These are experiments, not validated prices:

| Plan | Test price | Intended customer |
|---|---:|---|
| Free | KSh 0 | Limited trial credits; watermarked previews |
| Starter | KSh 999/month | Solo creator or small business |
| Pro | KSh 2,499/month | Frequent business content creation |
| Studio | KSh 6,999/month | Small teams and agencies |

Also test one-off credit packs for customers who do not want a subscription. Set generation limits and show credit costs before each paid action. Never promise unlimited generations until unit economics prove it is sustainable.

## What the product needs, in order

### Phase 1 — Make the current product reliable
- Test wallpaper and logo generation end to end on mobile and desktop.
- Confirm Cloudflare Worker routes, Turnstile verification, KV storage, and error handling.
- Add request throttling, per-user usage limits, and clear generation-cost controls.
- Keep all provider API keys in server-side secrets; never expose them in browser code.
- Add privacy, terms, support, and clear consent around public exchange listings.
- Track failures and latency without logging prompts or personal data unnecessarily.

### Phase 2 — Build the paid core
- Add secure accounts and user-owned saved projects.
- Add brand profiles and reusable visual styles.
- Add social post and campaign templates for the first customer segment.
- Add a credit ledger enforced on the server, not just in the browser.
- Integrate a payment provider after checking its current Kenya and international support, fees, refunds, and webhook security.
- Add receipts, billing history, cancellation, and support flows.

### Phase 3 — Prove retention
- Recruit 20–30 pilot businesses.
- Watch users complete real campaigns; fix the steps where they get stuck.
- Measure weekly active paying customers, repeat generations, conversion, churn, support burden, and gross margin per generation.
- Do not scale paid advertising until customers return and contribution margin is positive.

### Phase 4 — Expand the studio
Only after the core product retains paying users, consider product photography tools, short-form video, ad variations, team workspaces, agency plans, and an API.

## Revenue mathematics

A million dollars in annual recurring revenue means roughly $83,333 in monthly recurring revenue. Illustrative customer counts:

- At $10/month: about 8,334 paying customers.
- At $25/month: about 3,334 paying customers.
- At $50/month: about 1,667 paying customers.

These are revenue arithmetic, not forecasts. Actual outcomes depend on acquisition, retention, pricing, payment fees, inference costs, taxes, and support.

## First 30 days

1. Interview 15–20 target customers and choose one initial segment.
2. Test the existing generation workflow and document every failure.
3. Build a clickable prototype of the brand-kit-to-social-campaign workflow.
4. Recruit 10 pilot users and observe them using it.
5. Ask for payment only after the product delivers a result they value; record objections and willingness to pay.
6. Decide whether to build accounts, credits, and payments based on pilot evidence.

## Current repository baseline

The existing repository is a static GitHub Pages app with:
- Browser-based wallpaper and business-logo generation.
- A Cloudflare Worker that calls the image-generation API using a server-side secret.
- Cloudflare Turnstile checks for protected actions.
- A Cloudflare KV-backed company exchange and public ideas board.
- A progressive web app shell.

The repository does **not yet demonstrate** a complete paid SaaS business: user accounts, subscription billing, server-enforced credit balances, saved private brand projects, and business analytics need to be designed and tested.

## Decision rule

Build the smallest feature that helps the chosen customer create and publish better marketing content repeatedly. Validate it with real users before adding another major product area. Protect customer data, control AI costs, and measure retention before chasing scale.


## Digital Marketplace implementation status — 12 December 2026

- Added a dedicated Marketplace workspace and private product-draft preparation tools.
- Creators can select a saved local image, enter a title, category, description and indicative KSh price, and save a draft in the current browser.
- Product drafts can be previewed, downloaded as PNG, and deleted without changing the original saved creation.
- Draft metadata and images remain on the creator's device; this is not a public marketplace, account, cloud library, or cross-device sync.
- Public catalogue, secure checkout, verified orders, customer downloads, creator balances and payouts remain disabled.
- The existing Cloudflare Worker, OpenAI secret, Turnstile validation and existing exchange/ideas routes were not changed.

### Next commercial prerequisites

1. Confirm legal business identity and seller onboarding requirements.
2. Select and verify a payment provider for Kenya and intended international markets.
3. Define seller terms, content/licensing rules, refund/cancellation policy, fees and payout schedule.
4. Implement authenticated accounts, server-owned product files, order ledger and idempotent signed-webhook verification.
5. Grant file-download access only after the server verifies payment; add refunds, disputes, audit logs and rate limits.
