# CORE-017 — GENIUS PROFILE & PERSONAL SPACE

## Purpose
Deliver a private, account-scoped personal space for profile details, learning preferences, accessibility settings and self-defined learning goals.

## Existing data reused
- `profiles`: display name, handle and short bio.
- `user_preferences`: locale, timezone, accessibility and communication preferences.
- `user_settings`: theme, language and privacy settings.

## New data
`user_learning_goals` stores user-owned goals with a controlled domain and lifecycle. RLS restricts all operations to the owning authenticated user.

## Web implementation
- `/dashboard/profile` loads the authenticated user with `auth.getUser()` on the server.
- Profile and preferences are saved through server actions using the user's Supabase session and RLS.
- The profile is private by default. Selecting community visibility only records a preference; it does not publish the profile until a separately reviewed public-directory feature exists.
- Learning goals are private and do not imply a diagnosis or validated skill rating.

## Privacy and safety
- No exact date of birth or sensitive health/psychological profile is collected here.
- Age assurance remains governed by CORE-003 and must be completed before enabling age-sensitive features.
- Memory consent remains separate; profile settings do not silently enable memory capture.
- Never expose service-role credentials to the browser.

## Verification / limitations
- Migration: `20261205001200_personal_profile.sql`.
- Static checks and source tests are included.
- Before live use, apply migrations in a disposable dedicated ONLY GENIUS Supabase project, validate RLS with two distinct accounts, configure Auth redirect URLs, then run typecheck/tests/build in a network-enabled environment.
- `profileVisibility=community` is a preference only; public discovery and profile publication are not implemented.
