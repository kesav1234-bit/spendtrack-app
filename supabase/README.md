# Supabase setup

SpendTrack uses Supabase Postgres RPCs for account registration, PIN verification,
and per-user finance data. The migration stores PINs as bcrypt hashes, applies a
temporary lock after five incorrect PIN attempts, and protects finance data behind
short-lived server-issued session tokens.

1. Create a Supabase project.
2. In the Supabase SQL Editor, run the migration files in order:
   `202612110001_spendtrack_backend.sql`,
   `202612110002_spendtrack_profile_updates.sql`,
   `202612110003_spendtrack_profile_photos.sql`, then
   `202612110004_spendtrack_last_name.sql`, then
   `202612110005_spendtrack_email_verification.sql`.
3. Copy `.env.example` to `.env` in the project root.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from the Supabase project API settings.
   The anon/publishable key is intended for browser use. Never put a `service_role`
   key in this app or in a `VITE_` variable.
5. Restart the Vite server with `npm start`.

The database blocks direct table access and grants the browser only the defined RPCs.
Finance records are stored in Supabase Postgres and also cached in this browser.
The login identifier can be a username or an email address. Signup does not verify
email ownership; changing an email verifies access to the previously registered
address, while the replacement address is not independently verified.

## Email change verification

Changing an account email requires a four-digit code sent to its current email address.
Codes expire after 10 minutes, are stored as bcrypt hashes, allow at most five guesses,
and can be requested once per minute. The email change is committed only after the code
is verified.

The code is sent by the `spendtrack-email-change` Supabase Edge Function using Resend.
Deploy it after applying migration 005, then configure the Edge Function secrets
`RESEND_API_KEY` and `EMAIL_FROM`. `EMAIL_FROM` must be a sender address verified in
Resend. For example, with the Supabase CLI:

```text
supabase secrets set RESEND_API_KEY=re_your_key EMAIL_FROM="SpendTrack <no-reply@your-domain.com>"
supabase functions deploy spendtrack-email-change
```

Never put the Resend key or Supabase service-role key in the Vite environment or browser
code. Supabase provides `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions.

**Security note:** a four-digit PIN is not bank-grade authentication. The server
hashes PINs and rate-limits attempts, but there are only 10,000 possible PINs.
Do not reuse a bank PIN, and do not use this PIN-only flow for sensitive or
regulated financial accounts. This setup does not provide email recovery or MFA.
