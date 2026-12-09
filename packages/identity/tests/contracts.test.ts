import { describe, expect, it } from 'vitest';
import { canUseAuthenticatedModules, type IdentityPrincipal } from '../src/contracts';
const base: IdentityPrincipal = { userId: 'u1', email: 'person@example.com', emailVerified: true, accountStatus: 'active' };
describe('identity access gate', () => {
  it('allows a verified active account', () => expect(canUseAuthenticatedModules(base)).toBe(true));
  it('blocks unverified accounts', () => expect(canUseAuthenticatedModules({ ...base, emailVerified: false })).toBe(false));
  it('blocks restricted or suspended accounts', () => {
    expect(canUseAuthenticatedModules({ ...base, accountStatus: 'restricted' })).toBe(false);
    expect(canUseAuthenticatedModules({ ...base, accountStatus: 'suspended' })).toBe(false);
  });
});
