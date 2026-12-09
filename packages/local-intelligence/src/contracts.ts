export type DevicePlatform = 'android' | 'ios' | 'windows' | 'macos' | 'linux' | 'server' | 'unknown';
export type Connectivity = 'online' | 'offline' | 'limited' | 'unknown';
export type ComputeClass = 'constrained' | 'standard' | 'high' | 'unknown';
export interface DeviceProfile {
  platform: DevicePlatform;
  architecture: string;
  totalMemoryMb?: number;
  availableMemoryMb?: number;
  cpuCores?: number;
  accelerator?: 'none' | 'gpu' | 'npu' | 'metal' | 'cuda' | 'unknown';
  connectivity: Connectivity;
  measuredAt: string;
}
export interface ModelProfile {
  id: string;
  runtimeId: string;
  capabilities: string[];
  parameterBillions?: number;
  quantization?: 'q2' | 'q3' | 'q4' | 'q5' | 'q6' | 'q8' | 'fp16' | 'unknown';
  estimatedMemoryMb: number;
  minimumMemoryMb?: number;
  platforms: DevicePlatform[];
  requiresNetworkForDownload: boolean;
  downloaded: boolean;
  verified: boolean;
}
export interface ModelFit {
  modelId: string;
  eligible: boolean;
  reasons: string[];
  estimatedHeadroomMb?: number;
}
export interface LocalExecutionPolicy {
  allowLocal: boolean;
  allowCloud: boolean;
  offlineCapable: boolean;
  maxMemoryUseRatio: number;
  reserveMemoryMb: number;
  requireVerifiedModels: boolean;
}
export interface ModelCacheEntry { modelId: string; sizeMb: number; lastUsedAt: string; pinned: boolean; }
