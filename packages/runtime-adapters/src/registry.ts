import type { Capability, ExecutionMode } from '../../reasoning/src/contracts';
export type RuntimeKind = 'jan' | 'cactus' | 'cloud_provider' | 'other_local';
export interface RuntimeDescriptor {
  key: string; kind: RuntimeKind; endpoint: string; local: boolean; enabled: boolean;
  capabilities: Capability[]; supportedPlatforms: Array<'android'|'windows'|'macos'|'linux'|'server'|'wasm'>;
  health: 'unknown'|'healthy'|'degraded'|'offline';
}
export interface RuntimeSelectionInput { mode: ExecutionMode; required: Capability[]; allowLocal: boolean; allowCloud: boolean; preferredKeys?: string[] }
export function selectRuntime(runtimes: RuntimeDescriptor[], input: RuntimeSelectionInput): RuntimeDescriptor | null {
  const candidates = runtimes.filter(r => r.enabled && (r.local ? input.allowLocal : input.allowCloud) && r.health === 'healthy' && input.required.every(c => r.capabilities.includes(c)));
  const preferred = input.preferredKeys ?? [];
  candidates.sort((a,b) => {
    const ap = preferred.indexOf(a.key), bp = preferred.indexOf(b.key);
    const ar = ap < 0 ? Number.MAX_SAFE_INTEGER : ap, br = bp < 0 ? Number.MAX_SAFE_INTEGER : bp;
    if (ar !== br) return ar-br;
    if (input.mode === 'local_first' && a.local !== b.local) return a.local ? -1 : 1;
    if (input.mode === 'cloud_first' && a.local !== b.local) return a.local ? 1 : -1;
    return a.key.localeCompare(b.key);
  });
  return candidates[0] ?? null;
}
