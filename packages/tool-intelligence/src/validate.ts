import type { ToolDefinition, ToolInvocation } from './contracts';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** Small deterministic schema gate; execution adapters must still validate at their trust boundary. */
export function validateArguments(tool: ToolDefinition, args: unknown): string[] {
  if (!isRecord(args)) return ['arguments_must_be_object'];
  const errors: string[] = [];
  const known = new Set(tool.input.map((p) => p.name));
  for (const key of Object.keys(args)) if (!known.has(key)) errors.push(`unknown_argument:${key}`);
  for (const param of tool.input) {
    const value = args[param.name];
    if (value === undefined || value === null) { if (param.required) errors.push(`missing_argument:${param.name}`); continue; }
    const valid = param.type === 'array' ? Array.isArray(value)
      : param.type === 'object' ? isRecord(value)
      : param.type === 'number' ? typeof value === 'number' && Number.isFinite(value)
      : typeof value === param.type;
    if (!valid) { errors.push(`invalid_type:${param.name}`); continue; }
    if (typeof value === 'string' && param.maxLength !== undefined && value.length > param.maxLength) errors.push(`too_long:${param.name}`);
    if (param.enum && !param.enum.includes(value as string | number | boolean)) errors.push(`invalid_enum:${param.name}`);
  }
  return errors;
}

export function invocationMatchesDefinition(invocation: ToolInvocation, tool: ToolDefinition): boolean {
  return invocation.toolKey === tool.key && invocation.toolVersion === tool.version;
}
