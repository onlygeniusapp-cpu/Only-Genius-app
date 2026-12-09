import type { BenchmarkMetric, ModelTask } from './contracts';

export const BENCHMARK_PROTOCOL_VERSION = '1.0.0';
export const BENCHMARK_TASKS: readonly ModelTask[] = [
  'classification', 'extraction', 'summarization', 'translation', 'conversation',
  'reasoning', 'coding', 'research', 'vision', 'speech', 'transcription', 'embedding',
];

export function validateBenchmarkMetrics(metrics: BenchmarkMetric[]): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const item of metrics) {
    if (seen.has(item.name)) errors.push(`duplicate_metric:${item.name}`);
    seen.add(item.name);
    if (!Number.isFinite(item.value) || item.value < 0) errors.push(`invalid_value:${item.name}`);
    if (item.status === 'measured' && (!item.sampleCount || item.sampleCount < 1)) errors.push(`measured_metric_requires_samples:${item.name}`);
    if (item.p95 !== undefined && item.p50 !== undefined && item.p95 < item.p50) errors.push(`invalid_percentiles:${item.name}`);
  }
  return errors;
}
