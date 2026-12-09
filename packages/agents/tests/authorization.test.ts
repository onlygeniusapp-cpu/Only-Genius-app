import test from 'node:test';
import assert from 'node:assert/strict';
import { authorizeAgentInvocation, type AgentDefinition } from '../src/contracts';
const agent: AgentDefinition = {
  key: 'tutor-comunicacion', version: 1, displayName: 'Tutor de comunicación',
  owningModule: 'capacidad', enabled: true, riskLevel: 'low', allowedTools: ['explain'],
  allowedContextScopes: ['current_request', 'current_resource'], requiresUserInvocation: true,
};
test('requires explicit invocation and rejects unauthorized context', () => {
  assert.throws(() => authorizeAgentInvocation(agent, {
    requestId: 'r', actorUserId: 'u', agentKey: agent.key, requestedToolNames: ['explain'],
    context: [{ ref: 'private-memory', scope: 'explicitly_shared_memory' }], userInvoked: false,
  }), /USER_INVOCATION_REQUIRED/);
});
