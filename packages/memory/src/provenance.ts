import type { MemorySource, MemoryScope, MemoryType } from './contracts';

export interface MemoryProvenance {
  source: MemorySource;
  sourceRef?: string;
  capturedAt: string;
  consentReference: string;
  scope: MemoryScope;
  type: MemoryType;
  confidence: number;
}

export function validateMemoryProvenance(value: MemoryProvenance): boolean {
  return Boolean(value.consentReference.trim()) && Number.isFinite(Date.parse(value.capturedAt)) &&
    Number.isFinite(value.confidence) && value.confidence >= 0 && value.confidence <= 1 &&
    (value.source !== 'learning_event' || value.scope === 'learning') &&
    (value.source !== 'project_event' || value.scope === 'project');
}
