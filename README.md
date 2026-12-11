# SpendTrack

SpendTrack is a personal finance tracker for recording transactions, setting
budgets, and keeping investment holdings in one place. It is built with React,
TypeScript, and Supabase.

## Features

- Dashboard with spending and finance summaries
- Income and expense transaction tracking
- Monthly budgets and investment holdings
- Profile details and profile photos
- Light and dark themes
- Supabase-backed accounts and finance data
- Email-change verification using a four-digit code sent to the current email

## Requirements

- Node.js 18.x, 20.x, or 22+
- npm
- A Supabase project for account and finance data

## Run locally

1. Install dependencies:

   ```sh
   npm install
   ```

2. Copy the example environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

3. In `.env`, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` using the
   values from your Supabase project.

4. In the Supabase SQL Editor, run the migrations in order:

   - [`202612110001_spendtrack_backend.sql`](supabase/migrations/202612110001_spendtrack_backend.sql)
   - [`202612110002_spendtrack_profile_updates.sql`](supabase/migrations/202612110002_spendtrack_profile_updates.sql)
   - [`202612110003_spendtrack_profile_photos.sql`](supabase/migrations/202612110003_spendtrack_profile_photos.sql)
   - [`202612110004_spendtrack_last_name.sql`](supabase/migrations/202612110004_spendtrack_last_name.sql)
   - [`202612110005_spendtrack_email_verification.sql`](supabase/migrations/202612110005_spendtrack_email_verification.sql)

5. Start the development server:

   ```sh
   npm start
   ```

   Open `http://localhost:5173`.

## Email-change verification

The `spendtrack-email-change` Supabase Edge Function sends verification codes
through Resend. After applying migration 005, deploy the function and configure
these Edge Function secrets:

- `RESEND_API_KEY`: a Resend API key with sending access
- `EMAIL_FROM`: a sender address on a domain verified with Resend

For example, `EMAIL_FROM` can be `SpendTrack <no-reply@your-verified-domain.com>`.
Resend's `onboarding@resend.dev` test sender can only deliver to the email
associated with the Resend account; use a verified domain to send to other
addresses.

After linking the Supabase CLI to your project, configure the secrets and deploy
the function:

```sh
supabase secrets set RESEND_API_KEY=re_your_key EMAIL_FROM="SpendTrack <no-reply@your-verified-domain.com>"
supabase functions deploy spendtrack-email-change
```

Never put `RESEND_API_KEY` or the Supabase service-role key in `.env`, browser
code, or GitHub. Supabase provides its server-side URL and service-role key to
Edge Functions.

Verification codes expire after 10 minutes, allow at most five guesses, and
can be requested once per minute. Codes are stored as bcrypt hashes and the
email change is committed only after successful verification.

## Development commands

```sh
npm test
npm run build
```

## Security note

SpendTrack uses a four-digit PIN, which has limited security and is not suitable
for protecting bank or other regulated financial accounts. Do not reuse a bank
PIN. The current setup does not provide email recovery or multi-factor
authentication.

For additional Supabase details, see [`supabase/README.md`](supabase/README.md).
