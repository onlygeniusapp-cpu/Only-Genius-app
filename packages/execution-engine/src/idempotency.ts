/** Stable key for a task step attempt. Callers must persist and enforce uniqueness server-side. */
export function buildStepIdempotencyKey(taskId: string, stepId: string, logicalOperationVersion: string): string {
  return [taskId, stepId, logicalOperationVersion].map((part) => encodeURIComponent(part.trim())).join(':');
}

export function isDuplicateIdempotencyKey(key: string, previouslyAcceptedKeys: readonly string[]): boolean {
  return key.length > 0 && previouslyAcceptedKeys.includes(key);
}
