import type { ModelCacheEntry } from './contracts';
/** Least-recently-used eviction plan. Pinned models are never selected. */
export function planCacheEviction(entries: ModelCacheEntry[], requiredFreeMb: number): string[] {
  if (!Number.isFinite(requiredFreeMb) || requiredFreeMb <= 0) return [];
  const candidates = entries.filter(e => !e.pinned).sort((a,b) => a.lastUsedAt.localeCompare(b.lastUsedAt) || a.modelId.localeCompare(b.modelId));
  const removed: string[] = []; let freed = 0;
  for (const entry of candidates) { if (freed >= requiredFreeMb) break; removed.push(entry.modelId); freed += Math.max(0, entry.sizeMb); }
  return freed >= requiredFreeMb ? removed : [];
}
