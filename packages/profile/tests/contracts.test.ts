import { describe, expect, it } from 'vitest';
import { validateProfile } from '../src/contracts';

describe('profile validation', () => {
  it('accepts a valid private profile', () => {
    expect(validateProfile({ displayName: 'Ana López', handle: 'ana_01', bio: 'Aprendiendo.' })).toEqual([]);
  });
  it('rejects malformed handles and oversized biographies', () => {
    expect(validateProfile({ displayName: 'Ana', handle: 'a!', bio: 'x'.repeat(281) })).toEqual(['handle', 'bio']);
  });
});
