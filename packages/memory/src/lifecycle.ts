export type DeletionStatus = 'requested' | 'processing' | 'completed' | 'failed';
export interface MemoryDeletionRequest {
  id: string;
  ownerUserId: string;
  requestedAt: string;
  status: DeletionStatus;
  itemIds: string[];
  completedAt?: string;
}

export function mayCompleteDeletion(request: MemoryDeletionRequest, actorUserId: string): boolean {
  return request.ownerUserId === actorUserId && request.status === 'processing' &&
    request.itemIds.length > 0 && Number.isFinite(Date.parse(request.requestedAt));
}

export function deletionTransitionAllowed(from: DeletionStatus, to: DeletionStatus): boolean {
  const transitions: Record<DeletionStatus, DeletionStatus[]> = {
    requested: ['processing', 'failed'],
    processing: ['completed', 'failed'],
    completed: [],
    failed: ['processing'],
  };
  return transitions[from].includes(to);
}

export function retentionExpiry(createdAt: string, retentionDays: number): string | null {
  const timestamp = Date.parse(createdAt);
  if (!Number.isFinite(timestamp) || !Number.isInteger(retentionDays) || retentionDays < 1 || retentionDays > 3650) return null;
  return new Date(timestamp + retentionDays * 86_400_000).toISOString();
}
