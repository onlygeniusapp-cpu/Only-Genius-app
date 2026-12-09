import type { DeviceProfile, LocalExecutionPolicy, ModelProfile } from './contracts';
import { evaluateModelFit } from './model-fit';
export interface LocalModelSelection { selected: ModelProfile | null; rejected: Array<{ modelId: string; reasons: string[] }>; cloudAllowed: boolean; }
export function selectLocalModel(models: ModelProfile[], requiredCapabilities: string[], device: DeviceProfile, policy: LocalExecutionPolicy): LocalModelSelection {
  const evaluated = models.filter(m => requiredCapabilities.every(c => m.capabilities.includes(c))).map(model => ({ model, fit: evaluateModelFit(model, device, policy) }));
  const eligible = evaluated.filter(x => x.fit.eligible).sort((a,b) => a.model.estimatedMemoryMb - b.model.estimatedMemoryMb || a.model.id.localeCompare(b.model.id));
  return {
    selected: eligible[0]?.model ?? null,
    rejected: evaluated.filter(x => !x.fit.eligible).map(x => ({ modelId: x.model.id, reasons: x.fit.reasons })),
    cloudAllowed: policy.allowCloud && device.connectivity !== 'offline',
  };
}
