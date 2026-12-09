import type { DeviceProfile, LocalExecutionPolicy, ModelFit, ModelProfile } from './contracts';
import { usableMemoryMb } from './profile';
export function evaluateModelFit(model: ModelProfile, device: DeviceProfile, policy: LocalExecutionPolicy): ModelFit {
  const reasons: string[] = [];
  const budget = usableMemoryMb(device, policy.reserveMemoryMb, policy.maxMemoryUseRatio);
  if (!policy.allowLocal) reasons.push('local_execution_disabled');
  if (!model.platforms.includes(device.platform)) reasons.push('unsupported_platform');
  if (policy.requireVerifiedModels && !model.verified) reasons.push('model_not_verified');
  if (device.connectivity === 'offline' && !model.downloaded) reasons.push('model_not_cached_offline');
  if (device.connectivity !== 'online' && !model.downloaded && model.requiresNetworkForDownload) reasons.push('download_requires_network');
  if (budget === null) reasons.push('memory_unknown');
  else if (model.estimatedMemoryMb > budget) reasons.push('insufficient_memory_budget');
  if (model.minimumMemoryMb !== undefined && device.availableMemoryMb !== undefined && device.availableMemoryMb < model.minimumMemoryMb) reasons.push('below_model_minimum_memory');
  return { modelId: model.id, eligible: reasons.length === 0, reasons, ...(budget === null ? {} : { estimatedHeadroomMb: budget - model.estimatedMemoryMb }) };
}
