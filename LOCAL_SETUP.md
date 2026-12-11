# Run Studyflow locally

These steps are for a fresh extracted copy on your computer. They do not change the existing hosted website.

## Requirements

- Node.js 24 is recommended for running the included Node/SQLite tests. `package.json` permits Node 22.13 or newer.
- pnpm **11.25.0**, matching the project lockfile.
- Your own Supabase project for email/password login. No AI API key is required.

## 1. Install dependencies

Open Terminal in the extracted `studyflow` directory:

```sh
node --version
npm install --global pnpm@11.25.0
pnpm install --frozen-lockfile
```

Use the normal pnpm command on a Mac. `pnpm run install:ci` is a helper for the original managed Linux environment.

## 2. Set local configuration

```sh
cp .env.example .env.local
```

Edit `.env.local` in your editor:

```dotenv
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
SITE_ORIGIN=http://localhost:5173
SUPABASE_PHONE_ENABLED=false
LEGACY_OWNER_EMAIL=
```

Use the Supabase URL and publishable key from your own project. Keep the real values in `.env.local`, which Git ignores. Never use a service-role key for this configuration. Leave `LEGACY_OWNER_EMAIL` empty unless you need access to the old owner-only planner.

The export accepts HTTP only for the explicit local development addresses on port 5173 and the original managed-preview address. Public deployment origins must use HTTPS.

## 3. Prepare the local database

```sh
pnpm exec wrangler d1 migrations apply DB --local --config wrangler.local.jsonc --persist-to .wrangler/state
```

This applies the migrations under `drizzle/` to a local database. Wrangler tracks applied migrations, so rerunning the command applies only pending ones. The local database ID in `wrangler.local.jsonc` matches the placeholder used by `vite.config.ts`; do not use this configuration for a production deployment.

Local R2 storage is created by the development runtime when needed. No production student records or uploaded files are included in the download.

## 4. Configure development login

Use a separate Supabase development project if possible. Add your local callback URL to its allowed redirects:

```text
http://localhost:5173/auth/callback**
```

Set that development project's Site URL to `http://localhost:5173`. If using the same project as a live website, keep the live Site URL and add only the local redirect; do not replace live authentication settings without planning the change.

The email-link templates in `docs/SUPABASE_EMAIL_FIX.md` use a placeholder domain. Configure those templates for your intended development origin. Delivery requires a working sender; the publishable key cannot configure email or SMS providers. Keep SMS disabled until its provider is configured and tested.

## 5. Start the site

```sh
pnpm run dev
```

Open the printed local URL, normally `http://localhost:5173`. Keep `SITE_ORIGIN`, the browser URL and the allowed redirects consistent. Stop the server with Control+C. The landing page can render without working login configuration; protected lessons and chat require a confirmed account.

## 6. Run checks

```sh
pnpm exec tsc --noEmit
node tests/helper.test.mjs
node tests/auth.test.mjs
node tests/learning.test.mjs
node tests/videos.test.mjs
node --test tests/planner.test.mjs
```

For the built-Worker integration test:

```sh
pnpm run build
node tests/runtime.test.mjs
```

The integration test supplies its own fake Supabase responses and isolated local D1/R2. It sends no real email or SMS and needs no AI provider.

## Production hosting

GitHub stores the source; hosting runs the app. This code needs a Cloudflare-compatible Worker build, a D1 binding called `DB`, an R2 binding called `BUCKET`, the SQL migrations, Supabase authentication settings and runtime environment values.

The original site uses managed Sites hosting. Its private hosting-project ID is intentionally absent from the export. Pushing to a new GitHub repository does not link that repository to the existing deployment. A direct Cloudflare deployment needs real account-specific resources and configuration; the all-zero local database ID is not deployable production configuration.

References:
- https://developers.cloudflare.com/workers/vite-plugin/reference/cloudflare-environments/
- https://developers.cloudflare.com/workers/wrangler/commands/d1/
- https://developers.cloudflare.com/workers/local-development/local-data/
