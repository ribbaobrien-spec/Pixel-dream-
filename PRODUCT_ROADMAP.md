# Pixel Dream — AI Wallpaper & Logo Studio

A responsive browser-based AI creation studio with a company swap board. Create wallpapers, business logo ideas, and marketing campaign visuals, or post items and services your company can trade for something it needs.

## Live site

[Open Pixel Dream](https://ribbaobrien-spec.github.io/Pixel-dream-/)

The site is a static GitHub Pages app. It needs no build step.

## Security and privacy

The app keeps the OpenAI API key in Cloudflare Worker secrets and validates server-side request sizes and fields. The company exchange is public: a poster's business contact email is shown to visitors after they check the consent box. Do not post an address that should remain private.

Image creation and new swap offers require a Cloudflare Turnstile check validated by the Worker. This helps reduce automated abuse, but does not guarantee that every request is from a person. The image-generation endpoint can incur OpenAI charges, so set a hard spending limit or billing alert on the OpenAI account.

## Image generation and API key security

The browser sends image requests to the Cloudflare Worker at:

`https://hello-world-curly-water-4b09.ribbaobrien.workers.dev/generate`

The Worker calls OpenAI using the `OPENAI_API_KEY` secret configured in Cloudflare. The API key must stay in the Worker secret store; never put it in browser code, HTML, or this repository. Wallpaper and logo image generation require an OpenAI API account with image generation access and may incur API charges. The company exchange stores public swap listings in Cloudflare KV. Business contact emails appear on public offers only after the poster agrees.

The Worker accepts requests only from the Pixel Dream GitHub Pages origin and validates Turnstile tokens server-side for image generation and new swap offers. Cloudflare Worker settings need the `TURNSTILE_SECRET` secret as well as the existing `OPENAI_API_KEY`. If you move the site to a custom domain, update the Worker’s allowed origin and the Turnstile widget hostname too. The company exchange also needs a Cloudflare KV binding named `TRADE_LISTINGS` connected to the `pixel-dream-trades` namespace.

## Install Pixel Dream as a phone app

On Android, open the live site in Chrome and tap **Install app** when it appears, or choose **Install app** / **Add to Home screen** from Chrome’s menu.

On iPhone or iPad, open the site in Safari, tap **Share**, then **Add to Home Screen**.

After the first visit, the studio shell can open offline. Image generation still needs an internet connection.

## Deploy the static site

GitHub Pages serves the root of the `main` branch. Commits to `main` publish automatically.

## Configure the Worker

In Cloudflare, open the `hello-world-curly-water-4b09` Worker, then go to **Settings → Variables and Secrets**. Add `OPENAI_API_KEY` as a **Secret** and save. Do not add it as a public variable or commit it to GitHub.

The Worker source is in `worker.js`. Deploy that file to the Worker service after changing its code.


## Marketing creative studio

The Create workspace includes a marketing creative mode for generating campaign visual concepts. Enter a brand name, product or service, audience, optional offer, format, and visual direction. It uses the existing `/generate` Cloudflare Worker endpoint and existing Turnstile protection; it does not require a new API key or expose provider credentials. Review generated text and claims before publishing, because image models may render lettering imperfectly.


## Pixel Dream Studio v2 upgrade

The `My Studio` workspace adds a creator display name stored locally in the current browser and a private creation library backed by IndexedDB. Newly generated PNG images are saved on the same device/browser, with download and delete controls. This is not cloud backup, cross-device sync, or a user authentication system. Users should download important work.

### Current product areas

- **Creative studio:** wallpaper, logo, and campaign visual generation continue to use the existing Cloudflare Worker `/generate` endpoint. The OpenAI key remains a Worker secret; browser code does not contain it.
- **Creator library:** local IndexedDB storage, download, and delete. No account or server-side image storage is introduced.
- **Company exchange and community:** existing Worker-backed public swap and ideas endpoints remain unchanged.
- **Digital marketplace:** product preparation is available through saved assets. Public product listings, paid downloads, checkout, creator payouts, and subscription billing are not active in this release.
- **Accounts and payments:** a real multi-device account system and billing require trusted identity and payment providers, server-side webhook verification, order records, access control, privacy/terms/refund policies, and business verification. Do not collect card or mobile-money credentials in this static site.

### Before enabling commercial checkout

Choose a supported payment provider for the countries you will serve (for example, a Kenya-capable provider for M-Pesa/card payments and a separate international card option if needed). Configure credentials as Cloudflare Worker secrets, verify payment webhooks server-side, create orders only after verified payment, and grant download/subscription entitlements from the server. Never trust a browser success message as proof of payment. Add rate limits, spending limits, refund handling, customer support contact, and clear pricing before launch.

### Deployment

This remains a static GitHub Pages application with no build step. The service worker cache was bumped so returning visitors receive the new `studio.js` asset. Commits merged into `main` publish through GitHub Pages automatically. The existing Cloudflare Worker source and bindings are intentionally unchanged by this front-end upgrade.


## Digital Marketplace preparation workspace

The Digital Marketplace workspace lets a creator choose an image already saved in My Studio and prepare a private product draft with a title, category, description, and indicative KSh price. Draft metadata is stored in this browser's local storage and image previews use the existing device-local IndexedDB library. Drafts are not uploaded, public, searchable by other users, or backed up to an account. Download and back up original PNG assets.

**Commercial features are intentionally inactive:** there is no public product catalogue, customer checkout, payment collection, automated file delivery, creator balance, or payout processing. Do not enter payment credentials into the site. These capabilities require an account system, server-side product and order records, verified payment webhooks, entitlement checks, refund and dispute handling, and verified business/payment-provider onboarding. The existing Cloudflare Worker and its secrets are unchanged by the draft workspace.


## Complete upgrade programme — 14 December 2026

The complete direction is approved as a staged product programme. Preserve the static GitHub Pages architecture for the public front end and keep the existing Cloudflare Worker/API secrets server-side.

### Stage 1 — Creator library foundation (in progress)
- Improve the private IndexedDB library with search, type filters, sorting, favourites and renaming.
- Retain local-only privacy and make storage limitations clear.
- Keep original saved assets available to existing marketplace draft preparation.

### Stages 2–4 — Creative tools
- Upgrade wallpaper generation with guided styles, aspect-ratio presets, prompt assistance and clear quality/cost information.
- Add safe image-editing workflows for user-uploaded or generated images.
- Expand branding and advertising workflows with reusable brand profiles and export formats.
- Reuse the existing protected Worker image-generation route where supported; do not expose provider credentials or claim unsupported model capabilities.

### Stage 5 — Video (local library enhancement implemented)
- Keep local video upload, preview, homepage background selection and device-local IndexedDB storage.
- Add video-library search, sorting (newest, oldest, name, largest), rename, file-size/date metadata and result counts.
- Show saved-video storage totals and browser storage estimates where supported, warn near high storage use, and reject empty or oversized uploads.
- Distinguish local video features from actual AI video generation. AI video generation remains unavailable until a provider is selected, server-side credentials and usage limits are configured, costs are reviewed and content policies are validated.

### Stages 6–7 — Assistant and community
- Add prompt-writing and guided creative assistance with clear AI-generated output labels.
- Keep public community posts opt-in and retain moderation, abuse controls and privacy warnings.

### Stages 8–10 — Accounts, marketplace and paid plans
- Design authenticated user-owned cloud projects, storage quotas, account recovery and deletion/export controls.
- Implement server-owned product files, order ledger, payment-provider integration, signed webhook verification and entitlements before enabling checkout.
- Add subscriptions/credits only with server-enforced balances, transparent pricing, refunds, cancellation and spending limits.

### Release gates
Each stage requires mobile/desktop checks, security review, regression checks for existing workspaces, successful GitHub Pages deployment, and a live-site check. Cloudflare Worker changes are separate deployments and must not be assumed to deploy with GitHub Pages.


### Stage 6 — Guided Prompt Assistant (implemented)
- Upgrade the existing wallpaper prompt-polish control into a guided assistant that uses the creator’s selected art style, visual mood, composition and output format.
- Run assistance locally in the browser without sending an additional request, adding provider costs, or exposing credentials.
- Keep the creator in control: generated prompt text remains editable and must be reviewed before image generation.
- Expand the prompt field to the Worker-supported 700-character limit. The existing protected image-generation flow and Turnstile checks remain the only generation path.


### Stage 6 — Pixel Dream AI Assistant (source implemented; Worker release pending)
- A floating, mobile-responsive assistant helps users navigate the studio and get practical guidance for wallpapers, prompt writing, logo concepts, campaign visuals, image editing and the local creator library.
- The browser sends chat messages to the dedicated Cloudflare Worker /assistant route. OpenAI credentials remain in the Worker secret store, and a separate Turnstile action (assistant-chat) is verified server-side.
- Conversation history is limited to eight short messages. The Worker validates message and history shape/size before forwarding the request. Assistant replies are rendered as text, not HTML.
- GitHub Pages deployment publishes the interface and browser client only. The updated worker.js must be deployed separately to the existing Cloudflare Worker before live chat can work. The existing OPENAI_API_KEY and TURNSTILE_SECRET secrets must remain configured; no new key is required.
- Live chat remains unverified until the Worker update is deployed and a successful Turnstile-protected conversation is tested.


### Stage 6 — Workspace-aware Pixel Dream Assistant (source implemented; Worker release pending)
- The assistant client sends only the currently selected workspace identifier, not page content or private library data.
- The Worker accepts a fixed allowlist of workspace IDs and adds the corresponding workspace name to the assistant instructions; unknown values fall back to Creative Studio.
- This provides more relevant guidance without granting the assistant access to user files, local storage, or browser contents.
- Deploy the updated Worker separately from GitHub Pages and verify a Turnstile-protected conversation in each major workspace before marking this feature live.
