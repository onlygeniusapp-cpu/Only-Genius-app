export type AccountStatus = 'pending_verification' | 'active' | 'restricted' | 'suspended' | 'deletion_pending' | 'deleted';
export interface IdentityPrincipal { userId: string; email: string | null; emailVerified: boolean; accountStatus: AccountStatus; }
export interface PublicProfile { userId: string; displayName: string | null; preferredLanguage: string; }
export function canUseAuthenticatedModules(principal: IdentityPrincipal): boolean {
  return principal.emailVerified && principal.accountStatus === 'active';
}
