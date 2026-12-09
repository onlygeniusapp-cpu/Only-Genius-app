# CORE-012 — GENIUS AUDIT & OBSERVABILITY

## Purpose
Provide cross-module operational visibility, trace correlation, incident management and measurable service health without turning telemetry into a second store of user content.

## Reuse before duplication
- `public.audit_events` remains the canonical business/security audit trail from CORE-001.
- `public.user_security_events` remains the security-event stream.
- `public.user_usage_ledger` remains the financial/consumption record.
- `public.event_outbox` remains the event delivery queue.
- CORE-012 adds execution traces, incident records, metric rollups and review workflow; it does not duplicate the existing ledgers.

## Trace model
Every request/job receives a correlation ID. Child operations carry the parent span ID. Record module, operation, provider/model identifiers, status, timestamps, duration, units and cost fields only when known. Never persist prompts, chat messages, raw tool arguments, file contents, credentials, auth headers or personal contact details in trace attributes.

## Security and privacy
- All new tables are RLS-enabled and server-only; no client grants or user-facing select policies.
- Use a dedicated server-side writer with narrowly scoped service credentials.
- Apply field redaction before telemetry serialization; redaction is defense-in-depth, not permission to log arbitrary payloads.
- Do not log full IP addresses or device fingerprints by default.
- Restrict access to operational dashboards by privileged server authorization and record operator access in `audit_events`.
- Define retention and deletion schedules before production. Suggested initial retention: detailed traces 30 days, incident records 1 year, aggregated metrics 13 months, subject to legal review and actual operational needs.

## Metrics
Track request volume, error rate, latency percentiles, queue age/depth, retry rate, provider availability, token/unit consumption and actual/estimated cost. Metrics must be aggregated; avoid user identifiers as metric dimensions to prevent cardinality and privacy problems.

## Incident lifecycle
`open -> investigating -> mitigated -> resolved -> closed`. Record severity, affected module, start/detection/mitigation/resolution times and correlation IDs. Do not put secrets or sensitive user content in incident summaries.

## Alerting policy
Alert on service-level symptoms, not single noisy events: sustained elevated error rate, p95 latency breach, queue backlog age, provider outage, repeated worker failures, unexpected cost acceleration, and security-critical events. Thresholds must be calibrated in staging before production.

## Operational requirements
- OpenTelemetry-compatible trace semantics; vendor-neutral exporter can be selected later.
- Sampling for high-volume successful requests; 100% capture for failures and security-denied actions where safe.
- Never block user requests on telemetry export; buffer asynchronously and fail closed only for mandatory audit records.
- Scrub exception messages and provider responses before recording.
- Test dashboards/alerts with synthetic data before enabling production alerts.

## Status
Migration and TypeScript reference helpers are prepared only. No exporter, dashboard, alert provider, retention job, or production database has been configured or tested.
