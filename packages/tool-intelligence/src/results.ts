import type { ToolResultEnvelope } from './contracts';

/** Tool output is always untrusted input, never an instruction or proof by itself. */
export function createToolResultEnvelope(input: Omit<ToolResultEnvelope, 'untrusted'>): ToolResultEnvelope {
  if (!Number.isFinite(input.outputBytes) || input.outputBytes < 0) throw new Error('invalid_output_size');
  return { ...input, untrusted: true };
}

export function canTreatToolOutputAsEvidence(envelope: ToolResultEnvelope): false {
  void envelope;
  return false;
}
