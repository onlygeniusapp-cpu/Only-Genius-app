import { describe, expect, it } from 'vitest';
import { assessSafety, canInvokeAgentTool } from '../src/policy';

describe('CORE-010 safety policy', () => {
  it('routes unknown risk to human review', () => {
    expect(assessSafety({ risk:'unknown', targetType:'message', policyKey:'base', policyVersion:'1', rationaleCode:'uncertain', actorType:'system' }).decision).toBe('human_review');
  });
  it('does not invoke tools without explicit grants and resource permission', () => {
    expect(canInvokeAgentTool({ userVerified:true, accountActive:true, toolExplicitlyGranted:false, resourcePermissionGranted:true, ageEligible:true })).toBe(false);
  });
  it('allows only when all prerequisites are satisfied', () => {
    expect(canInvokeAgentTool({ userVerified:true, accountActive:true, toolExplicitlyGranted:true, resourcePermissionGranted:true, ageEligible:true })).toBe(true);
  });
});
