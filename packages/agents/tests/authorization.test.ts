import { describe, expect, it } from 'vitest';
import { authorizeAgentInvocation, type AgentDefinition } from '../src/contracts';

const agent: AgentDefinition = {
  key: 'tutor-comunicacion', version: 1, displayName: 'Tutor de comunicación',
  owningModule: 'capacidad', enabled: true, riskLevel: 'low', allowedTools: ['explain'],
  allowedContextScopes: ['current_request', 'current_resource'], requiresUserInvocation: true,
};

describe('agent authorization', () => {
  it('requires explicit invocation and rejects unauthorized context', () => {
    expect(() => authorizeAgentInvocation(agent, {
      requestId: 'r', actorUserId: 'u', agentKey: agent.key, requestedToolNames: ['explain'],
      context: [{ ref: 'private-memory', scope: 'explicitly_shared_memory' }], userInvoked: false,
    })).toThrow('USER_INVOCATION_REQUIRED');
  });
});
