export type TraceStatus = 'started' | 'succeeded' | 'failed' | 'denied' | 'cancelled' | 'timed_out';
export type Environment = 'development' | 'staging' | 'production';

export interface OperationTrace {
  correlationId: string;
  parentSpanId?: string;
  actorUserId?: string;
  moduleKey: string;
  operationKey: string;
  providerKey?: string;
  modelKey?: string;
  status: TraceStatus;
  startedAt: string;
  finishedAt?: string;
  durationMs?: number;
  inputUnits?: number;
  outputUnits?: number;
  estimatedCost?: number;
  actualCost?: number;
  errorCode?: string;
  environment: Environment;
  attributes?: Record<string, string | number | boolean | null>;
}

export interface IncidentInput {
  incidentKey: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  summary: string;
  affectedModule?: string;
  correlationIds?: string[];
}

export interface MetricSample {
  metricKey: string;
  dimensionKey?: string;
  value: number;
  occurredAt: string;
}
