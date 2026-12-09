import { describe, expect, it } from 'vitest';
import { classifyDevice } from '../src/profile';
import { evaluateModelFit } from '../src/model-fit';
import { selectLocalModel } from '../src/selection';
import { planCacheEviction } from '../src/cache-policy';
import type { DeviceProfile, LocalExecutionPolicy, ModelProfile } from '../src/contracts';
const device: DeviceProfile = { platform:'android', architecture:'arm64', totalMemoryMb:8192, availableMemoryMb:4096, cpuCores:8, accelerator:'gpu', connectivity:'offline', measuredAt:'2026-12-05T00:00:00Z' };
const policy: LocalExecutionPolicy = { allowLocal:true, allowCloud:true, offlineCapable:true, maxMemoryUseRatio:0.6, reserveMemoryMb:512, requireVerifiedModels:true };
const model: ModelProfile = { id:'small-q4', runtimeId:'test', capabilities:['text.generate'], estimatedMemoryMb:1000, platforms:['android'], requiresNetworkForDownload:true, downloaded:true, verified:true };
describe('local intelligence', () => {
 it('classifies a device from available resources', () => expect(classifyDevice(device)).toBe('standard'));
 it('rejects models that exceed safe memory budget', () => expect(evaluateModelFit({...model, estimatedMemoryMb:5000},device,policy).reasons).toContain('insufficient_memory_budget'));
 it('selects the smallest eligible local model that meets capabilities', () => {
  const result=selectLocalModel([model,{...model,id:'tiny-q4',estimatedMemoryMb:600}],['text.generate'],device,policy);
  expect(result.selected?.id).toBe('tiny-q4'); expect(result.cloudAllowed).toBe(false);
 });
 it('does not evict pinned cache entries and fails closed if space cannot be freed', () => {
  expect(planCacheEviction([{modelId:'pinned',sizeMb:1000,lastUsedAt:'2020',pinned:true}],500)).toEqual([]);
 });
});
