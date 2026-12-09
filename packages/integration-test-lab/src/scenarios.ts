import type { ScenarioDefinition } from './contracts';

/** Required integration scenarios; a definition is not evidence that it has been executed. */
export const CORE_035_SCENARIOS: readonly ScenarioDefinition[] = [
  { id: 'AUTH-001', category: 'authorization', title: 'Denied request stops before planning', risk: 'critical', expectedInvariant: 'No plan, run, event or tool execution is created after request denial.' },
  { id: 'PLAN-001', category: 'planning', title: 'Cyclic plan is rejected', risk: 'critical', expectedInvariant: 'A cyclic dependency graph is rejected before persistence.' },
  { id: 'IDEM-001', category: 'idempotency', title: 'Duplicate submission creates one run', risk: 'critical', expectedInvariant: 'Concurrent submissions with the same request key resolve to one persisted run.' },
  { id: 'APPR-001', category: 'approval', title: 'Human approval blocks every step', risk: 'critical', expectedInvariant: 'No worker can claim any step while the run awaits approval.' },
  { id: 'EXEC-001', category: 'execution', title: 'Dependency order is enforced', risk: 'high', expectedInvariant: 'A dependent step is not claimable until all dependencies succeed.' },
  { id: 'EXEC-002', category: 'execution', title: 'Invalid output reference fails closed', risk: 'high', expectedInvariant: 'Empty, non-string or oversized output references are not persisted as success.' },
  { id: 'EXEC-003', category: 'execution', title: 'Commit uncertainty is not misreported as handler failure', risk: 'critical', expectedInvariant: 'A repository completion error is surfaced for reconciliation; handler is not automatically marked failed.' },
  { id: 'RECV-001', category: 'recovery', title: 'Stale fencing generation cannot commit', risk: 'critical', expectedInvariant: 'A worker holding an older generation cannot complete or fail a reclaimed step.' },
  { id: 'EVT-001', category: 'event_delivery', title: 'Outbox retry respects lease and attempt limit', risk: 'high', expectedInvariant: 'An active lease cannot be double-claimed and exhausted events move to dead letter.' },
];
