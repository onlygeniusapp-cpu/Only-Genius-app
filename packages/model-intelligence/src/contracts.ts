export type ModelModality = 'text' | 'image' | 'audio' | 'video' | 'embedding' | 'multimodal';
export type ModelTask = 'classification' | 'extraction' | 'summarization' | 'translation' | 'conversation' | 'reasoning' | 'coding' | 'research' | 'vision' | 'speech' | 'transcription' | 'embedding';
export type MeasurementStatus = 'measured' | 'estimated' | 'unavailable';
export interface ModelArtifact {
  id: string;
  provider: string;
  family: string;
  version: string;
  revision?: string;
  artifactSha256?: string;
  license: string;
  licenseUrl?: string;
  weightsLicense?: string;
  modalities: ModelModality[];
  capabilities: string[];
  parameterBillions?: number;
  quantization?: string;
  contextWindow?: number;
  platforms: string[];
  runtimeIds: string[];
  sourceUrl?: string;
  verified: boolean;
}
export interface BenchmarkMetric {
  name: 'quality' | 'firstTokenMs' | 'tokensPerSecond' | 'peakMemoryMb' | 'energyWh' | 'costPerMillionTokens';
  value: number;
  unit: string;
  status: MeasurementStatus;
  sampleCount?: number;
  p50?: number;
  p95?: number;
}
export interface BenchmarkResult {
  id: string;
  modelId: string;
  modelRevision: string;
  artifactSha256?: string;
  task: ModelTask;
  datasetId: string;
  datasetVersion: string;
  protocolVersion: string;
  deviceId: string;
  runtimeId: string;
  runtimeVersion: string;
  measuredAt: string;
  metrics: BenchmarkMetric[];
  limitations: string[];
}
export interface TaskRequest {
  task: ModelTask;
  requiredCapabilities: string[];
  complexity: 1 | 2 | 3 | 4 | 5;
  minimumQuality: number;
  maxLatencyMs?: number;
  maxMemoryMb?: number;
  maxCostPerMillionTokens?: number;
  preferLocal: boolean;
}
export interface CandidateAssessment {
  modelId: string;
  eligible: boolean;
  score: number;
  reasons: string[];
}
