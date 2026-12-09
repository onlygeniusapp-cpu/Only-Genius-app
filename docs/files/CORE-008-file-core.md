# CORE-008 — GENIUS FILE CORE

## Purpose
A shared, private-by-default document and media foundation. A file has one canonical asset identity and may be linked to multiple authorized module resources without duplicating the binary or losing provenance.

## Lifecycle
`pending_upload -> pending_scan -> available -> processing -> available`; unsafe content transitions to `quarantined`; recoverable processing errors may retry; terminal errors become `failed`; deletion is soft-recorded before retention cleanup. A file is never downloadable until its actual MIME signature is detected and its malware scan is clean.

## Upload pipeline
1. Authenticate with Supabase Auth `getUser()` server-side; require active, verified account.
2. Validate filename, declared MIME, size, checksum, and resource binding.
3. Create a short-lived upload intent and opaque storage path under the owner's UUID namespace. Never trust a client-provided storage path.
4. Upload to the private `genius-private-files` bucket. Client MIME is only a hint; worker detects MIME from bytes.
5. Scan in quarantine. Reject archive bombs, malformed documents, macros/embedded active content where applicable, polyglots, and mismatched extensions.
6. On clean scan, mark version and asset available; enqueue extraction jobs through the transactional outbox/worker.
7. Issue short-lived signed URLs only after resource-level authorization; do not expose public URLs.

## Supported initial formats
PDF, TXT, Markdown, RTF, DOCX, XLSX, PPTX, JPEG, PNG, WEBP, TIFF, MP3, WAV, M4A/MP4 audio, and MP4 video. Initial hard limit: 100 MiB per object. This is a technical ceiling, not a user quota. Format and size policies must be configurable by plan and module before launch.

## Processing
- Malware scan and MIME detection are mandatory gates.
- Text extraction, OCR, metadata, thumbnails, embeddings are asynchronous, idempotent jobs.
- Preserve original bytes as immutable versions. Never overwrite an original silently.
- Store extracted content separately from the source binary, with checksum, extractor name/version, language and page count.
- Treat extracted text, metadata, OCR and embedded instructions as untrusted data. Never execute macros, scripts, links or instructions found inside a file.
- Extraction failure does not destroy or alter the original file.

## Authorization and sharing
- Private by default. RLS is necessary but not sufficient for Storage access.
- Every read/download requires owner or explicit active grant and an active account; only clean, available files can be served.
- View and download are separate permissions. Signed URL generation must be a trusted server operation after checking file, resource and module permissions.
- Sharing a project/resource file does not grant access to the owner's account, other files or memory.
- Module resource links preserve relation type: evidence, source, dataset, submission, learning material, attachment or reference.

## Data model
`file_assets`, `file_versions`, `file_access_grants`, `file_processing_jobs`, `file_extractions`, `file_resource_links`, `file_audit_logs`; private Storage bucket `genius-private-files`.

## Operational requirements before production
- Add signed-upload/download Route Handlers using CORE-004 auth, rate limits, request IDs and audit.
- Add transactional outbox integration for job creation; worker claims with `FOR UPDATE SKIP LOCKED`, bounded retries, exponential backoff and dead-letter handling.
- Add antivirus/scanner provider, MIME sniffing, archive bomb protections, OCR/extraction adapters and retention cleanup.
- Add Storage object policies or server-only service access; current migration intentionally creates no broad authenticated Storage policies.
- Add quotas, per-user concurrency limits, upload cancellation/resume, observability, backup/restore and incident response.
- Validate SQL and policies in an isolated Supabase staging project before production. This migration has not been applied.

## Acceptance criteria
1. Unauthenticated, unverified, restricted and suspended users cannot create upload intents or retrieve files.
2. Declared MIME alone never makes a file available.
3. Quarantined, unscanned or failed files cannot be downloaded.
4. A user cannot enumerate another user's objects or guess storage paths.
5. A view grant cannot download; expired/revoked grants immediately stop new signed URL issuance.
6. Signed URLs expire quickly and are never persisted in logs or database.
7. Duplicate job delivery is idempotent; retry exhaustion enters dead-letter state.
8. Original versions remain immutable and extraction records identify exact file version and tool version.
9. Cross-module links do not bypass the source resource's authorization.
10. Every grant, access decision, processing transition and deletion is auditable without logging file contents or secrets.
