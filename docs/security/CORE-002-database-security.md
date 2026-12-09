# CORE-002 — Database and Security Foundation

## Database rules
1. `auth.users` is the credential source of truth. Do not duplicate passwords or create a parallel credential table.
2. All user-owned rows carry an explicit owner/actor reference.
3. Shared resources use explicit membership and permission records; membership never grants access to the owner's entire account.
4. Every exposed application table has RLS enabled.
5. Authorization decisions must not use user-editable `raw_user_meta_data` claims.
6. Avoid `SECURITY DEFINER`; if a future use case truly requires it, isolate it in a non-exposed schema, validate `auth.uid()` inside the function and restrict EXECUTE grants.
7. Do not expose service-role/secret keys to browsers or `NEXT_PUBLIC_*` variables.
8. Audit and usage records are append-only by application policy; corrections use compensating entries.

## Initial schema scope
The first migration creates only cross-cutting foundation tables:
- profiles and preferences
- user consents
- collaboration spaces, memberships and invitations
- security events and audit events
- transactional outbox
- usage ledger

Feature-specific tables remain in their module migrations.

## RLS strategy
- Private user data: owner-only policies.
- Collaboration spaces: owner or active member may read; membership role governs writes.
- Invitations: inviter or intended invitee may read; only authorized owners/admins may create/revoke.
- Audit/security/outbox/usage: no direct client access by default. Server-side service operations write these records.

## Migration discipline
- Review SQL before applying.
- Apply to isolated development first.
- Verify table definitions, RLS flags and policies with catalog queries.
- Run security/performance advisors.
- Promote the same migration to staging, then production after backup and approval.
