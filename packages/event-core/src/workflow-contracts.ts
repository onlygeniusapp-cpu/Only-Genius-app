export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

export type Condition =
  | { op: 'exists'; path: string }
  | { op: 'eq' | 'neq'; path: string; value: JsonPrimitive }
  | { op: 'gt' | 'gte' | 'lt' | 'lte'; path: string; value: number }
  | { op: 'and' | 'or'; conditions: Condition[] }
  | { op: 'not'; condition: Condition };

export type WorkflowNode =
  | { id: string; kind: 'task'; taskType: string; dependsOn: string[]; input: Record<string, JsonValue>; timeoutMs: number; maxAttempts: number }
  | { id: string; kind: 'condition'; dependsOn: string[]; condition: Condition; onTrue: string[]; onFalse: string[] }
  | { id: string; kind: 'emit_event'; dependsOn: string[]; eventType: string; payload: Record<string, JsonValue> };

export interface WorkflowDefinition {
  id: string;
  version: number;
  trigger: { eventType: string; schemaVersion: number; condition?: Condition };
  nodes: WorkflowNode[];
  maxDurationMs: number;
  maxConcurrentTasks: number;
  enabled: boolean;
}

export type WorkflowRunStatus = 'queued' | 'running' | 'waiting' | 'succeeded' | 'failed' | 'cancelled' | 'timed_out';
export type WorkflowNodeStatus = 'blocked' | 'ready' | 'running' | 'waiting' | 'succeeded' | 'failed' | 'skipped' | 'cancelled';

export interface WorkflowRun {
  id: string;
  workflowId: string;
  workflowVersion: number;
  triggerEventId: string;
  correlationId: string;
  status: WorkflowRunStatus;
  createdAt: string;
  deadlineAt: string;
}

export interface WorkflowNodeRun {
  id: string;
  workflowRunId: string;
  nodeId: string;
  status: WorkflowNodeStatus;
  attempt: number;
  output?: JsonValue;
  errorCode?: string;
}
