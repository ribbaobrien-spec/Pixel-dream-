# Pixel Dream Accounts 1.0 setup

This branch adds Supabase email/password accounts, email verification, password-reset requests, sign-out, and private generated-image history. Billing and admin roles are not included.

## 1. Create Supabase project
1. Create a project at https://supabase.com/dashboard.
2. In Project Settings → API, copy the Project URL and publishable/anon client key.
3. In Authentication → URL Configuration, add:
   - https://ribbaobrien-spec.github.io/Pixel-dream-/
   - https://ribbaobrien-spec.github.io/Pixel-dream-/index.html
4. Enable the Email provider and keep email confirmation enabled.

## 2. Configure frontend
Edit auth-config.js and replace YOUR_PROJECT_ID and YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY. The publishable/anon key is intended for browser use. Never use the service_role key in frontend code.

## 3. Create private history storage
Run the complete supabase/schema.sql file in Supabase SQL Editor. It creates the generated_images table, private pixel-dream-images bucket, and per-user row/storage policies.

## 4. Configure Cloudflare Worker
In the hello-world-curly-water-4b09 Worker, add these plain-text variables:
- SUPABASE_URL — your project URL, e.g. https://YOUR_PROJECT_ID.supabase.co
- SUPABASE_ANON_KEY — the same publishable/anon key used by the frontend (not a service_role key)

Keep OPENAI_API_KEY and TURNSTILE_SECRET as Cloudflare Secrets. Do not put either secret in GitHub or browser code. Deploy the updated worker.js after merging this branch. Until the Worker is configured and deployed, image generation will require setup and will not work.

## 5. Deploy and test
1. Review and merge the pull request.
2. Wait for GitHub Pages to publish.
3. Deploy worker.js and add the two Supabase variables.
4. Open Pixel Dream, create an account, and verify your email.
5. Sign in, complete Turnstile, generate an image, and open the account menu to see Saved creations.
6. Test sign-out, sign-in, and password reset.

The browser session is managed by Supabase. The Worker independently checks the access token with Supabase before calling OpenAI. Image generation is account-gated; the public exchange and community retain their existing behavior. Saved image objects are private and history links expire after five minutes.
