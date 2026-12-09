import {describe,expect,it} from 'vitest';
import {createOrchestrationPlan} from '../src/orchestrator';
describe('GENIUS agent orchestration planner',()=>{
 it('selects evidence specialists for verification',()=>{const p=createOrchestrationPlan({task:'verification',budgetAvailable:1});expect(p.agentKeys).toContain('evidence_analyst');expect(p.agentKeys.length).toBeLessThanOrEqual(2);});
 it('honors explicit choices and deduplicates',()=>{const p=createOrchestrationPlan({task:'general',requestedAgentKeys:['analyst','analyst','debate_agent'],maxAgents:2,budgetAvailable:1});expect(p.agentKeys).toEqual(['analyst','debate_agent']);});
 it('bounds fan-out and steps when budget is zero',()=>{const p=createOrchestrationPlan({task:'research',maxAgents:99,maxSteps:99,budgetAvailable:0});expect(p.agentKeys).toHaveLength(1);expect(p.maxSteps).toBeLessThanOrEqual(3);expect(p.budgetCeiling).toBe(0);});
 it('does not recursively select orchestrator',()=>{const p=createOrchestrationPlan({task:'general',requestedAgentKeys:['orchestrator'],budgetAvailable:1});expect(p.agentKeys).not.toContain('orchestrator');});
});
