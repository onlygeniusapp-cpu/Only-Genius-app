import { describe, expect, it } from 'vitest';
import { MODULE_REGISTRY, findModule, validateRegistry } from '../src/modules/registry';

describe('module registry', () => {
  it('has unique valid module definitions', () => expect(validateRegistry()).toEqual([]));
  it('keeps CAPACIDAD and ERUDITOS as separate product modules', () => {
    expect(findModule('capacidad')?.capabilities).toContain('communication-coaching');
    expect(findModule('eruditos')?.capabilities).toContain('conversation-circles');
  });
  it('does not misrepresent specified modules as deployed', () => {
    expect(MODULE_REGISTRY.filter(m => m.status === 'enabled')).toHaveLength(0);
  });
});
