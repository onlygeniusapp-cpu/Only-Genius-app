import { describe, expect, it } from 'vitest';
import { canClaimBePresentedAsEstablished, evidenceBalance, validateConfidence } from '../src/epistemology';

describe('knowledge epistemology safeguards', () => {
  it('does not promote hypotheses or opinions to established facts', () => {
    expect(canClaimBePresentedAsEstablished('hypothesis')).toBe(false);
    expect(canClaimBePresentedAsEstablished('opinion')).toBe(false);
    expect(canClaimBePresentedAsEstablished('established_fact')).toBe(true);
  });
  it('validates confidence bounds', () => {
    expect(validateConfidence(0)).toBe(true);
    expect(validateConfidence(1)).toBe(true);
    expect(validateConfidence(1.1)).toBe(false);
    expect(validateConfidence(Number.NaN)).toBe(false);
  });
  it('keeps supporting and contradicting evidence distinct', () => {
    expect(evidenceBalance(['supports', 'contradicts', 'supports'])).toEqual({ supporting: 2, contradicting: 1, contextual: 0, limitations: 0, replications: 0 });
  });
});
