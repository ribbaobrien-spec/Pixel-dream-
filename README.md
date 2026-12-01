# Pixel Dream — AI Wallpaper & Logo Studio

A responsive browser-based AI creation studio with a company swap board. Create wallpapers and business logo ideas, or post items and services your company can trade for something it needs.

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


## User accounts and saved creations

The account system uses Supabase Auth for email/password sign-up, email verification, sign-in, password reset, and sign-out. Image generation is protected by a verified Supabase access token: the browser sends the token to the Cloudflare Worker, and the Worker checks it with Supabase before calling OpenAI.

Generated images can be saved to a private Supabase Storage bucket with per-user access policies. Setup instructions, required project configuration, and the SQL schema are in [AUTH_SETUP.md](./AUTH_SETUP.md) and [supabase/schema.sql](./supabase/schema.sql).

Before enabling account features, create a Supabase project, configure `auth-config.js`, run the SQL schema, and add `SUPABASE_URL` and `SUPABASE_ANON_KEY` to the Cloudflare Worker. Keep `OPENAI_API_KEY` and `TURNSTILE_SECRET` as Cloudflare Secrets. Never use a Supabase `service_role` key in the browser or repository.
