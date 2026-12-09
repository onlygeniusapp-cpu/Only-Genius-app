# CORE-016 — GENIUS IDENTITY: authentication vertical slice

## Scope delivered
- Email/password registration and sign-in via Supabase Auth Server Actions.
- Email confirmation callback using PKCE code exchange.
- Server-side session validation using `auth.getUser()`.
- Protected dashboard route; unauthenticated visitors are redirected to login.
- Sign-out Server Action.
- Minimal dark interface aligned with the approved black/champagne direction.
- Typed account-state gate in `packages/identity`.

## Security decisions
- Supabase Auth owns passwords; application tables never store password hashes.
- Browser/server application uses only the Supabase anon/publishable key. `SUPABASE_SERVICE_ROLE_KEY` is not referenced by web code.
- Server Components validate identity with `auth.getUser()`, not an unverified `getSession()` result.
- Callback `next` accepts only a local absolute path and rejects protocol-relative redirects.
- Registration requires a 12-character minimum and email verification. Rate limiting/CAPTCHA must be enabled before public launch.
- The profile display name is untrusted user metadata and is rendered as text only.
- Dashboard currently proves authenticated identity only. Before exposing protected product data, enforce account status, age eligibility, resource permissions and RLS at each domain operation.

## Configuration
Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL` in a local environment. Configure Supabase Auth Site URL and allowed redirect URL `/auth/callback`. Keep service-role and provider secrets server-only. Use a dedicated ONLY GENIUS Supabase project; do not point this scaffold at unrelated production projects.

## Not yet delivered
Password reset, phone OTP, MFA, CAPTCHA/rate limiting, verified age/guardian workflows, account deletion/export flows, production email templates, and live Supabase integration tests. No migration was added or applied. CORE-003's Auth trigger and schema must be tested in an isolated development project.

## Acceptance checks
1. Unauthenticated `/dashboard` redirects to `/login`.
2. Valid email/password sign-in creates a server-validated session.
3. Invalid credentials return a generic error without disclosing whether an account exists.
4. Signup requests email confirmation; it does not silently activate an unverified account.
5. Callback rejects external redirect destinations.
6. Sign-out clears the Supabase session.
7. Browser bundle contains no service-role key.
