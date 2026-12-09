import { AGENT_CATALOG } from './catalog';
export interface OrchestrationRequest { task:string; requestedAgentKeys?:string[]; mode?:'single'|'sequential'|'parallel'|'review'; maxAgents?:number; maxSteps?:number; budgetAvailable:number }
export interface OrchestrationPlan { mode:'single'|'sequential'|'parallel'|'review'; agentKeys:string[]; maxSteps:number; budgetCeiling:number; rationale:string }
const taskAgents: Record<string,string[]> = { learning:['genius_tutor'], research:['research_agent','evidence_analyst'], analysis:['analyst'], debate:['debate_agent','evidence_analyst'], verification:['evidence_analyst','research_agent'], general:['my_genius'] };
/** Deterministic bounded planner. It plans only; it never invokes models or tools. */
export function createOrchestrationPlan(input:OrchestrationRequest):OrchestrationPlan {
 const maxAgents=Math.max(1,Math.min(input.maxAgents??2,5)); const maxSteps=Math.max(1,Math.min(input.maxSteps??4,20));
 const budgetCeiling=Math.max(0,input.budgetAvailable);
 const requested=(input.requestedAgentKeys??[]).filter((key)=>AGENT_CATALOG.some((a)=>a.key===key&&key!=='orchestrator'));
 const candidates=requested.length?requested:(taskAgents[input.task]??taskAgents.general);
 const selected=[...new Set(candidates)].slice(0,maxAgents); const affordable=budgetCeiling>0?selected:selected.slice(0,1);
 const agentKeys=affordable.length?affordable:['my_genius'];
 return { mode:input.mode??(agentKeys.length>1?'sequential':'single'), agentKeys, maxSteps:Math.min(maxSteps,agentKeys.length*3), budgetCeiling, rationale:requested.length?'Selección explícita del usuario, limitada por topes.':'Selección mínima por capacidad; requiere autorización antes de ejecutar.' };
}
