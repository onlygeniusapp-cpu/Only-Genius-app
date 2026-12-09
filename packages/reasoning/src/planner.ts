import type { ReasoningPlan, ReasoningRequest, ReasoningStage, Capability } from './contracts';
const stageCapabilities: Record<ReasoningStage, Capability[]> = {
  understand: ['text_generation'], decompose: ['reasoning'], plan: ['reasoning'],
  gather_evidence: ['tool_calling'], analyze: ['reasoning'], challenge: ['reasoning'],
  validate: ['reasoning','structured_output'], synthesize: ['text_generation'], completed: [], blocked: [],
};
const taskStages: Record<ReasoningRequest['taskType'], ReasoningStage[]> = {
  general: ['understand','decompose','plan','analyze','validate','synthesize'],
  learning: ['understand','decompose','plan','analyze','validate','synthesize'],
  research: ['understand','decompose','plan','gather_evidence','analyze','challenge','validate','synthesize'],
  analysis: ['understand','decompose','plan','analyze','challenge','validate','synthesize'],
  debate: ['understand','decompose','gather_evidence','analyze','challenge','validate','synthesize'],
  verification: ['understand','decompose','gather_evidence','analyze','challenge','validate','synthesize'],
  multimodal: ['understand','decompose','plan','gather_evidence','analyze','validate','synthesize'],
};
export function createReasoningPlan(request: ReasoningRequest): ReasoningPlan {
  if (!request.objective.trim()) throw new Error('OBJECTIVE_REQUIRED');
  if (!Number.isFinite(request.availableBudgetUsd) || request.availableBudgetUsd < 0) throw new Error('INVALID_BUDGET');
  if (!request.allowLocalRuntime && !request.allowCloudRuntime) throw new Error('NO_RUNTIME_AVAILABLE');
  const stages = taskStages[request.taskType];
  const steps = stages.map((stage, i) => ({
    id: `${i+1}-${stage}`, stage, objective: stageObjective(stage), requiredCapabilities: stageCapabilities[stage],
    requiresEvidence: stage === 'gather_evidence' || stage === 'validate',
    requiresHumanApproval: stage === 'gather_evidence' && request.explicitlyGrantedToolKeys.length === 0,
  }));
  return {
    taskType: request.taskType, steps, maxIterations: Math.max(1,Math.min(request.maxIterations ?? 2,4)),
    executionMode: request.executionMode, budgetCeilingUsd: request.availableBudgetUsd,
    toolKeys: [...new Set(request.explicitlyGrantedToolKeys)], contextIds: [...new Set(request.explicitlyGrantedContextIds)],
    stopConditions: ['budget_ceiling_reached','user_cancelled','permission_denied','iteration_limit_reached','validated_answer_ready'],
  };
}
function stageObjective(stage: ReasoningStage): string {
  const objectives: Record<ReasoningStage,string> = {
    understand:'Identificar objetivo, restricciones y ambigüedades.', decompose:'Dividir el problema en preguntas o subproblemas verificables.',
    plan:'Elegir el camino mínimo y las capacidades necesarias.', gather_evidence:'Recopilar evidencia solo mediante fuentes y herramientas autorizadas.',
    analyze:'Analizar evidencia, supuestos, alternativas y relaciones.', challenge:'Buscar contraejemplos, contradicciones y explicaciones alternativas.',
    validate:'Comprobar consistencia, fuentes, cálculos y limitaciones.', synthesize:'Presentar una respuesta clara con evidencia e incertidumbre.', completed:'Tarea terminada.', blocked:'Tarea detenida por permisos, presupuesto o falta de capacidad.',
  };
  return objectives[stage];
}
