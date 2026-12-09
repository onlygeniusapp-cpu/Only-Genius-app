import { describe, expect, it } from 'vitest';
import { TranslationEngine } from '../src/engine';
import type { TranslationCache, TranslationProvider, TranslationProviderRegistry } from '../src/engine';
import type { TranslationPolicy, TranslationRequest, TranslationResult } from '../src/contracts';

const policy: TranslationPolicy = {
  enabled: true, allowedProviders: ['mock'], allowExternalProcessing: true,
  requireConsentForSensitiveContent: true, maxCharacters: 5000, cacheTtlSeconds: 300,
  requireHumanReviewFor: ['research'],
};
const baseRequest: Omit<TranslationRequest, 'sourceLocale' | 'protectedSpans'> = {
  requestId: 'r-1', contentId: 'm-1', contentVersion: 1, targetLocale: 'es',
  contentKind: 'message', text: 'Read `foo()` at https://example.org [12]', requesterId: 'u-1',
};
function provider(transform: (text: string) => string = (text) => `Traducción: ${text}`): TranslationProvider {
  return {
    capabilities: { providerKey: 'mock', supportedPairs: [{ source: '*', target: 'es' }], supportsGlossaries: false, supportsContext: false, supportsStructuredContent: false },
    async translate(request) {
      return {
        requestId: request.requestId, contentId: request.contentId, contentVersion: request.contentVersion,
        sourceLocale: request.sourceLocale, targetLocale: request.targetLocale,
        translatedText: transform(request.text), status: 'complete', quality: 'machine',
        providerKey: 'mock', createdAt: new Date(0).toISOString(), warnings: [], protectedSpansRestored: false,
      } satisfies TranslationResult;
    },
  };
}
function registry(item: TranslationProvider): TranslationProviderRegistry { return { list: () => [item] }; }

class MemoryCache implements TranslationCache {
  values = new Map<string, TranslationResult>();
  async get(key: string) { return this.values.get(key); }
  async set(key: string, value: TranslationResult) { this.values.set(key, value); }
}

describe('translation engine', () => {
  it('masks and restores code, URLs and citations around provider translation', async () => {
    const engine = new TranslationEngine(registry(provider()));
    const result = await engine.translate({ request: { ...baseRequest, sourceLocale: 'en' }, policy, hasSensitiveConsent: true });
    expect(result.kind).toBe('translated');
    if (result.kind === 'translated') {
      expect(result.result.translatedText).toContain('`foo()`');
      expect(result.result.translatedText).toContain('https://example.org');
      expect(result.result.translatedText).toContain('[12]');
      expect(result.result.protectedSpansRestored).toBe(true);
    }
  });

  it('fails closed if a provider drops a protected placeholder', async () => {
    const engine = new TranslationEngine(registry(provider(() => 'Texto traducido')));
    const result = await engine.translate({ request: { ...baseRequest, sourceLocale: 'en' }, policy, hasSensitiveConsent: true });
    expect(result).toEqual({ kind: 'failed', reason: 'protected_content_changed' });
  });

  it('blocks external translation without consent', async () => {
    const engine = new TranslationEngine(registry(provider()));
    const result = await engine.translate({ request: { ...baseRequest, sourceLocale: 'en' }, policy, hasSensitiveConsent: false });
    expect(result).toEqual({ kind: 'blocked', reason: 'sensitive_content_consent_required' });
  });

  it('does not call a provider when source and target match', async () => {
    let calls = 0;
    const wrapped = provider();
    const counted: TranslationProvider = { capabilities: wrapped.capabilities, async translate(request) { calls += 1; return wrapped.translate(request); } };
    const engine = new TranslationEngine(registry(counted));
    const result = await engine.translate({ request: { ...baseRequest, sourceLocale: 'es' }, policy, hasSensitiveConsent: true });
    expect(result.kind).toBe('not_needed');
    expect(calls).toBe(0);
  });

  it('uses a requester-scoped cache and returns a cache hit', async () => {
    const cache = new MemoryCache();
    let calls = 0;
    const wrapped = provider();
    const counted: TranslationProvider = { capabilities: wrapped.capabilities, async translate(request) { calls += 1; return wrapped.translate(request); } };
    const engine = new TranslationEngine(registry(counted), cache);
    const first = await engine.translate({ request: { ...baseRequest, sourceLocale: 'en' }, policy, hasSensitiveConsent: true });
    const second = await engine.translate({ request: { ...baseRequest, requestId: 'r-2', sourceLocale: 'en' }, policy, hasSensitiveConsent: true });
    expect(first.kind).toBe('translated');
    expect(second.kind).toBe('translated');
    if (second.kind === 'translated') expect(second.cacheHit).toBe(true);
    expect(calls).toBe(1);
  });

  it('marks research translation for human review', async () => {
    const engine = new TranslationEngine(registry(provider()));
    const result = await engine.translate({ request: { ...baseRequest, sourceLocale: 'en', contentKind: 'research' }, policy, hasSensitiveConsent: true });
    expect(result.kind).toBe('translated');
    if (result.kind === 'translated') expect(result.result.status).toBe('needs_review');
  });
});
