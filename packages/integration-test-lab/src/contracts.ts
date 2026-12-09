export type ScenarioCategory = 'authorization' | 'planning' | 'idempotency' | 'approval' | 'execution' | 'recovery' | 'event_delivery';
export type ScenarioStatus = 'passed' | 'failed' | 'not_run' | 'blocked';

export interface ScenarioDefinition {
  id: string;
  category: ScenarioCategory;
  title: string;
  risk: 'critical' | 'high' | 'medium';
  expectedInvariant: string;
}

export interface ScenarioResult {
  scenarioId: string;
  status: ScenarioStatus;
  durationMs: number;
  evidence: string[];
  failureCode?: string;
}

export interface IntegrationReport {
  suiteId: string;
  generatedAt: string;
  sourceRevision?: string;
  results: ScenarioResult[];
  summary: { passed: number; failed: number; notRun: number; blocked: number };
  productionGate: 'blocked' | 'review_required' | 'eligible_for_staging';
}
