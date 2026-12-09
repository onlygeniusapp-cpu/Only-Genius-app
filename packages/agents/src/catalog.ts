export type AgentRisk = 'low' | 'medium' | 'high';
export type AgentCapability = 'teach' | 'research' | 'analyze' | 'debate' | 'evidence' | 'coordinate';
export interface AgentDefinition { key: string; name: string; description: string; capabilities: AgentCapability[]; risk: AgentRisk; requiresInvocation: true; maxOutputTokens: number }
export const AGENT_CATALOG: readonly AgentDefinition[] = [
 { key:'my_genius', name:'MY GENIUS', description:'Asistente personal general que coordina capacidades autorizadas.', capabilities:['coordinate'], risk:'low', requiresInvocation:true, maxOutputTokens:1200 },
 { key:'genius_tutor', name:'GENIUS TUTOR', description:'Enseña y adapta explicaciones y ejercicios al objetivo de aprendizaje.', capabilities:['teach'], risk:'low', requiresInvocation:true, maxOutputTokens:1200 },
 { key:'research_agent', name:'RESEARCH AGENT', description:'Estructura preguntas de investigación y planes de búsqueda de fuentes.', capabilities:['research'], risk:'medium', requiresInvocation:true, maxOutputTokens:1600 },
 { key:'analyst', name:'ANALYST', description:'Descompone problemas, contrasta alternativas y explicita supuestos.', capabilities:['analyze'], risk:'medium', requiresInvocation:true, maxOutputTokens:1400 },
 { key:'debate_agent', name:'DEBATE AGENT', description:'Formula argumentos, objeciones y contraargumentos de buena fe.', capabilities:['debate'], risk:'medium', requiresInvocation:true, maxOutputTokens:1400 },
 { key:'evidence_analyst', name:'EVIDENCE ANALYST', description:'Examina calidad, límites y trazabilidad de evidencia.', capabilities:['evidence'], risk:'medium', requiresInvocation:true, maxOutputTokens:1400 },
 { key:'orchestrator', name:'ORCHESTRATOR', description:'Selecciona el conjunto mínimo de especialistas y ordena su colaboración.', capabilities:['coordinate'], risk:'low', requiresInvocation:true, maxOutputTokens:900 },
] as const;
export function getAgent(key: string): AgentDefinition | undefined { return AGENT_CATALOG.find((agent) => agent.key === key); }
