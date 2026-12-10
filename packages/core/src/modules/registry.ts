export type ModuleStatus = 'specified' | 'scaffolded' | 'integrated' | 'enabled' | 'disabled';
export type ModuleDependency = 'identity' | 'access' | 'api' | 'ai-router' | 'agents' | 'memory' | 'knowledge' | 'files' | 'events' | 'notifications' | 'billing' | 'safety' | 'observability' | 'learning';

export interface ModuleDefinition {
  key: string;
  version: string;
  status: ModuleStatus;
  dependsOn: ModuleDependency[];
  capabilities: string[];
  sensitive: boolean;
}

// Status reflects repository readiness, not a claim of production deployment.
export const MODULE_REGISTRY: readonly ModuleDefinition[] = [
  { key: 'genius-ai', version: '0.1.0', status: 'scaffolded', dependsOn: ['identity','access','api','ai-router','agents','memory','safety','billing','observability'], capabilities: ['chat','model-routing','agent-orchestration'], sensitive: true },
  { key: 'capacidad', version: '0.1.0', status: 'specified', dependsOn: ['identity','access','api','ai-router','agents','memory','learning','knowledge'], capabilities: ['communication-coaching','writing-practice','speech-practice','assertive-communication'], sensitive: false },
  { key: 'eruditos', version: '0.1.0', status: 'specified', dependsOn: ['identity','access','api','events','notifications','safety','knowledge'], capabilities: ['conversation-circles','guided-practice','respectful-debate'], sensitive: true },
  { key: 'research-lab', version: '0.1.0', status: 'specified', dependsOn: ['identity','access','api','ai-router','agents','memory','knowledge','files','events','billing','safety','observability'], capabilities: ['research-projects','evidence-analysis','reproducibility'], sensitive: true },
  { key: 'knowledge-universe', version: '0.1.0', status: 'specified', dependsOn: ['identity','access','api','knowledge','files','events','safety'], capabilities: ['concept-maps','claim-review','knowledge-proposals'], sensitive: false },
  { key: 'open-arena', version: '0.1.0', status: 'specified', dependsOn: ['identity','access','api','ai-router','agents','memory','events','notifications','billing','safety','observability'], capabilities: ['live-debate','voice-sessions','agent-participation'], sensitive: true },
] as const;

export function findModule(key: string): ModuleDefinition | undefined {
  return MODULE_REGISTRY.find((module) => module.key === key);
}

export function validateRegistry(registry: readonly ModuleDefinition[] = MODULE_REGISTRY): string[] {
  const errors: string[] = [];
  const keys = new Set<string>();
  for (const module of registry) {
    if (keys.has(module.key)) errors.push(`duplicate-module:${module.key}`);
    keys.add(module.key);
    if (!module.key || !/^\d+\.\d+\.\d+$/.test(module.version)) errors.push(`invalid-identity:${module.key}`);
    if (new Set(module.capabilities).size !== module.capabilities.length) errors.push(`duplicate-capability:${module.key}`);
    if (module.dependsOn.includes(module.key as ModuleDependency)) errors.push(`self-dependency:${module.key}`);
  }
  return errors;
}
