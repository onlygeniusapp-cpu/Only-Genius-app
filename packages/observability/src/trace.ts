import type { OperationTrace } from './contracts';

export function finalizeTrace(
  trace: OperationTrace,
  finishedAt: string,
  status: Exclude<OperationTrace['status'], 'started'>,
): OperationTrace {
  const start = Date.parse(trace.startedAt);
  const end = Date.parse(finishedAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
    throw new Error('INVALID_TRACE_TIME_RANGE');
  }
  return { ...trace, status, finishedAt, durationMs: end - start };
}
