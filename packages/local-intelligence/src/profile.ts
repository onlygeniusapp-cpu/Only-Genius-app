import type { ComputeClass, DeviceProfile } from './contracts';
export function classifyDevice(profile: DeviceProfile): ComputeClass {
  const memory = profile.availableMemoryMb ?? profile.totalMemoryMb;
  if (memory === undefined || profile.cpuCores === undefined) return 'unknown';
  if (memory < 2500 || profile.cpuCores <= 4) return 'constrained';
  if (memory < 6000 || profile.cpuCores <= 6) return 'standard';
  return 'high';
}
export function usableMemoryMb(profile: DeviceProfile, reserveMemoryMb: number, maxMemoryUseRatio: number): number | null {
  const available = profile.availableMemoryMb ?? profile.totalMemoryMb;
  if (available === undefined || !Number.isFinite(available) || available <= 0) return null;
  const ratio = Math.min(0.8, Math.max(0.1, maxMemoryUseRatio));
  return Math.max(0, Math.floor(available * ratio - Math.max(0, reserveMemoryMb)));
}
