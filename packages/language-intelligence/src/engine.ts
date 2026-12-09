import type {
  TranslationPolicy, TranslationProvider, TranslationRequest, TranslationResult,
  SupportedLocale, TranslationQuality,
} from './contracts';
import { authorizeTranslation } from './policy';
import { extractProtectedSpans } from './protected-spans';

export interface LanguageDetector {
  detect(text: string): Promise<SupportedLocale | 'und'>;
}

export interface TranslationCache {
  get(key: string): Promise<TranslationResult | undefined>;
  set(key: string, value: TranslationResult, ttlSeconds: number): Promise<void>;
}

export interface TranslationProviderRegistry {
  list(): readonly TranslationProvider[];
}

export type TranslationOutcome =
  | { kind: 'not_needed'; sourceLocale: SupportedLocale; targetLocale: SupportedLocale }
  | { kind: 'blocked'; reason: string }
  | { kind: 'translated'; result: TranslationResult; cacheHit: boolean }
  | { kind: 'failed'; reason: 'no_provider' | 'provider_error' | 'invalid_provider_result' | 'protected_content_changed' | 'invalid_protected_span' };

export interface TranslationEngineInput {
  request: Omit<TranslationRequest, 'sourceLocale' | 'protectedSpans'> & {
    sourceLocale?: SupportedLocale | 'und';
    protectedSpans?: TranslationRequest['protectedSpans'];
  };
  policy: TranslationPolicy;
  hasSensitiveConsent: boolean;
}

function hashKey(value: string): string {
  // FNV-1a is used only for cache-key compaction, never for security or anonymization.
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `ogt1_${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

function supports(provider: TranslationProvider, source: SupportedLocale | 'und', target: SupportedLocale): boolean {
  return provider.capabilities.supportedPairs.some((pair) => pair.target === target && (pair.source === '*' || pair.source === source));
}

function selectProvider(registry: TranslationProviderRegistry, policy: TranslationPolicy, source: SupportedLocale | 'und', target: SupportedLocale): TranslationProvider | undefined {
  return registry.list()
    .filter((provider) => policy.allowedProviders.includes(provider.capabilities.providerKey))
    .filter((provider) => supports(provider, source, target))
    .sort((a, b) => a.capabilities.providerKey.localeCompare(b.capabilities.providerKey))[0];
}

function maskProtected(text: string, spans: TranslationRequest['protectedSpans']): { text: string; tokens: Array<{ token: string; value: string }> } {
  const ordered = [...spans].sort((a, b) => b.start - a.start);
  let masked = text;
  const tokens: Array<{ token: string; value: string }> = [];
  ordered.forEach((span, reverseIndex) => {
    if (span.start < 0 || span.end > text.length || span.start >= span.end || text.slice(span.start, span.end) !== span.value) return;
    const index = spans.findIndex((candidate) => candidate.start === span.start && candidate.end === span.end && candidate.value === span.value);
    const token = `OGPROTECTEDTOKEN${index}END`;
    masked = masked.slice(0, span.start) + token + masked.slice(span.end);
    tokens.push({ token, value: span.value });
  });
  return { text: masked, tokens };
}

function restoreProtected(translated: string, tokens: Array<{ token: string; value: string }>): string | undefined {
  let output = translated;
  for (const item of tokens) {
    const first = output.indexOf(item.token);
    if (first < 0 || output.indexOf(item.token, first + item.token.length) >= 0) return undefined;
    output = output.slice(0, first) + item.value + output.slice(first + item.token.length);
  }
  return output;
}

function cacheKey(request: TranslationRequest, providerKey: string): string {
  return hashKey(JSON.stringify({
    requesterId: request.requesterId,
    contentId: request.contentId,
    contentVersion: request.contentVersion,
    sourceLocale: request.sourceLocale,
    targetLocale: request.targetLocale,
    contentKind: request.contentKind,
    text: request.text,
    glossaryId: request.glossaryId ?? null,
    contextSummary: request.contextSummary ?? null,
    providerKey,
  }));
}

function validProviderResult(result: TranslationResult, request: TranslationRequest, providerKey: string): boolean {
  return result.requestId === request.requestId
    && result.contentId === request.contentId
    && result.contentVersion === request.contentVersion
    && result.sourceLocale === request.sourceLocale
    && result.targetLocale === request.targetLocale
    && result.providerKey === providerKey
    && typeof result.translatedText === 'string'
    && result.translatedText.trim().length > 0
    && result.translatedText.length <= Math.max(request.text.length * 8, 2000);
}

export class TranslationEngine {
  constructor(
    private readonly providers: TranslationProviderRegistry,
    private readonly cache?: TranslationCache,
    private readonly detector?: LanguageDetector,
  ) {}

  async translate(input: TranslationEngineInput): Promise<TranslationOutcome> {
    const detected = input.request.sourceLocale && input.request.sourceLocale !== 'und'
      ? input.request.sourceLocale
      : this.detector ? await this.detector.detect(input.request.text).catch(() => 'und' as const) : 'und';
    if (detected !== 'und' && detected === input.request.targetLocale) {
      return { kind: 'not_needed', sourceLocale: detected, targetLocale: input.request.targetLocale };
    }

    const provider = selectProvider(this.providers, input.policy, detected, input.request.targetLocale);
    if (!provider) return { kind: 'failed', reason: 'no_provider' };
    const request: TranslationRequest = {
      ...input.request,
      sourceLocale: detected,
      protectedSpans: [],
    };
    const authorization = authorizeTranslation(request, input.policy, provider.capabilities.providerKey, input.hasSensitiveConsent);
    if (!authorization.allowed) return { kind: 'blocked', reason: authorization.reason ?? 'policy_denied' };

    const key = cacheKey(request, provider.capabilities.providerKey);
    const cached = await this.cache?.get(key).catch(() => undefined);
    if (cached && cached.status === 'complete' && cached.contentVersion === request.contentVersion) {
      return { kind: 'translated', result: { ...cached, requestId: request.requestId }, cacheHit: true };
    }

    const automatic = extractProtectedSpans(request.text).spans;
    const supplied = input.request.protectedSpans ?? [];
    if (supplied.some((span) => span.start < 0 || span.end > request.text.length || span.start >= span.end || request.text.slice(span.start, span.end) !== span.value)) {
      return { kind: 'failed', reason: 'invalid_protected_span' };
    }
    const combined = [...automatic, ...supplied]
      .sort((a, b) => a.start - b.start || b.end - a.end)
      .filter((span, index, all) => index === 0 || span.start >= all[index - 1].end);
    const masked = maskProtected(request.text, combined);
    const providerRequest: TranslationRequest = { ...request, text: masked.text, protectedSpans: [] };

    let providerResult: TranslationResult;
    try {
      providerResult = await provider.translate(providerRequest);
    } catch {
      return { kind: 'failed', reason: 'provider_error' };
    }
    if (!validProviderResult(providerResult, providerRequest, provider.capabilities.providerKey)) {
      return { kind: 'failed', reason: 'invalid_provider_result' };
    }
    const restored = restoreProtected(providerResult.translatedText, masked.tokens);
    if (restored === undefined) return { kind: 'failed', reason: 'protected_content_changed' };

    const needsReview = input.policy.requireHumanReviewFor.includes(request.contentKind);
    const result: TranslationResult = {
      ...providerResult,
      requestId: request.requestId,
      contentId: request.contentId,
      contentVersion: request.contentVersion,
      sourceLocale: detected,
      targetLocale: request.targetLocale,
      translatedText: restored,
      status: needsReview ? 'needs_review' : 'complete',
      quality: 'machine' satisfies TranslationQuality,
      warnings: [...providerResult.warnings, ...(needsReview ? ['human_review_required'] : [])],
      protectedSpansRestored: true,
    };
    if (result.status === 'complete') await this.cache?.set(key, result, input.policy.cacheTtlSeconds).catch(() => undefined);
    return { kind: 'translated', result, cacheHit: false };
  }
}
