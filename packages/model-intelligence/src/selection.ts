import type { BenchmarkResult, CandidateAssessment, ModelArtifact, TaskRequest } from './contracts';

function metric(result: BenchmarkResult, name: string) {
  return result.metrics.find((item) => item.name === name && item.status === 'measured')?.value;
}

/** Conservative selection: only measured quality can satisfy a quality floor. */
export function assessModel(artifact: ModelArtifact, results: BenchmarkResult[], request: TaskRequest): CandidateAssessment {
  const reasons: string[] = [];
  if (!artifact.verified) reasons.push('artifact_not_verified');
  if (!request.requiredCapabilities.every((capability) => artifact.capabilities.includes(capability))) {
    reasons.push('required_capability_missing');
  }
  const result = results
    .filter((item) => item.modelId === artifact.id && item.modelRevision === artifact.version && item.task === request.task)
    .sort((a, b) => b.measuredAt.localeCompare(a.measuredAt))[0];
  if (!result) reasons.push('no_matching_benchmark');
  const quality = result ? metric(result, 'quality') : undefined;
  const latency = result ? metric(result, 'firstTokenMs') : undefined;
  const memory = result ? metric(result, 'peakMemoryMb') : undefined;
  const cost = result ? metric(result, 'costPerMillionTokens') : undefined;
  if (quality === undefined || quality < request.minimumQuality) reasons.push('quality_below_threshold_or_unmeasured');
  if (request.maxLatencyMs !== undefined && (latency === undefined || latency > request.maxLatencyMs)) reasons.push('latency_limit_not_met');
  if (request.maxMemoryMb !== undefined && (memory === undefined || memory > request.maxMemoryMb)) reasons.push('memory_limit_not_met');
  if (request.maxCostPerMillionTokens !== undefined && (cost === undefined || cost > request.maxCostPerMillionTokens)) reasons.push('cost_limit_not_met');
  // Complexity is a routing hint, never a substitute for task-specific benchmark evidence.
  const score = (quality ?? 0) * 100 - (latency ?? 1_000_000) / 1000 - (memory ?? 1_000_000) / 100_000 - (cost ?? 1_000_000) / 100_000;
  return { modelId: artifact.id, eligible: reasons.length === 0, score, reasons };
}

export function rankModels(artifacts: ModelArtifact[], results: BenchmarkResult[], request: TaskRequest): CandidateAssessment[] {
  return artifacts.map((artifact) => assessModel(artifact, results, request))
    .sort((a, b) => Number(b.eligible) - Number(a.eligible) || b.score - a.score);
}

export function complexityQualityFloor(complexity: TaskRequest['complexity']): number {
  // Neutral default scale; product policy may raise these floors after evaluation.
  return [0, 0.55, 0.65, 0.75, 0.85, 0.92][complexity];
}
