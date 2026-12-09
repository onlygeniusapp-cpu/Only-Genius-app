# CORE-003 — Identity & Access

**Status:** migration and implementation contract prepared; not applied to Supabase.

## Identity model
- Personal accounts only; no organization or institutional tenant model.
- Supabase Auth owns credentials, verification and session lifecycle.
- `profiles` is a presentation projection, not an authorization source.
- User-editable metadata (`raw_user_meta_data`) is never trusted for roles, age assurance, account status or permissions.
- Account status is server-managed. Clients cannot activate themselves, remove restrictions or create access grants.

## Provisioning
`on_auth_user_created_only_genius` provisions `profiles`, `user_preferences`, `user_settings` and `user_age_settings` in the Auth user-creation transaction. The initial status is `active` only when Supabase Auth reports email or phone confirmation; otherwise it remains `pending_verification`. A database trigger records every initial and subsequent status transition in `user_account_status_history`.

Only `display_name` is read from user metadata, as presentation data. It grants no privileges.

## Age and safety
The foundation stores an age band and assurance state, not an exact date of birth. `unknown` is the safe initial state. Age-sensitive features must fail closed until jurisdiction-appropriate age assurance and guardian-consent flows are implemented. A checkbox alone is not proof of guardian consent.

This is not a complete child-safety compliance implementation. Before launch, implement jurisdiction-aware assurance, guardian verification where required, retention limits and age-appropriate feature policies.

## Resource-scoped authorization
- Collaboration spaces belong to individual resources, not an entire account.
- `resource_access_grants` represents explicit resource-level capabilities.
- Grants are written only by trusted server-side authorization paths.
- `create_collaboration_space` atomically creates a space and owner membership.
- `accept_collaboration_invitation` requires a verified Auth identity, checks account/email match and expiry, and never overwrites an existing membership role.
- Client-editable metadata is never an authorization claim.

## Sensitive operations
Deletion requests, data exports, age assurance, account restrictions, audit/security events, usage ledger and access grants are server-managed. Client access is read-only where appropriate.

Deletion must be orchestrated: revoke sessions, disable access, retain only legally required records, delete/anonymize dependent records, then delete the Auth identity. Never implement deletion as a direct client-side `DELETE`.

## API contracts to implement
- `POST /api/identity/profile` — update allowlisted profile fields only.
- `PATCH /api/identity/settings` — update user-owned settings.
- `POST /api/identity/age-assurance` — server-validated age assurance workflow.
- `POST /api/collaboration/spaces` — call `app_private.create_collaboration_space`.
- `POST /api/collaboration/invitations/:id/accept` — call `app_private.accept_collaboration_invitation`.
- `POST /api/account/data-export` — enqueue export job.
- `POST /api/account/deletion` — create deletion request and revoke sessions through trusted orchestration.

Endpoints validate inputs, derive identity from the verified server session, rate-limit requests and emit audit events. Never accept the acting `user_id` from the client.

## Required tests before merge
1. Auth signup provisions exactly one profile/preferences/settings/age row.
2. Unconfirmed account remains pending; client cannot update `account_status`.
3. User A cannot read or update User B settings, age row or account history.
4. Client cannot create or alter access grants.
5. Anonymous user cannot execute collaboration RPCs.
6. Collaboration owner membership is created atomically.
7. Expired invitation cannot be accepted.
8. Invitation addressed to another account/email cannot be accepted.
9. Successful invitation acceptance is idempotent and creates one active membership.
10. Deletion/export requests are isolated to the requesting user.
11. `raw_user_meta_data` cannot assign privileged roles or age assurance.
12. Verify every new public table has RLS enabled and no unintended anon grants.
