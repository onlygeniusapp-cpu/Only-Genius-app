import { describe, expect, it } from 'vitest';
import { getLocaleMetadata, authorizeTranslation, buildTranslationDisplay, extractProtectedSpans, negotiateLocale, normalizeLocale, shouldTranslate, verifyProtectedSpans } from '../src';
import type { LanguagePreferences, TranslationPolicy, TranslationRequest } from '../src';

const prefs: LanguagePreferences = { interfaceLocale: 'es', preferredContentLocale: 'es', additionalLocales: ['en'], translationMode: 'automatic', showOriginalByDefault: true, preserveTechnicalTerms: true };
const policy: TranslationPolicy = { enabled: true, allowedProviders: ['provider-a'], allowExternalProcessing: true, requireConsentForSensitiveContent: true, maxCharacters: 5000, cacheTtlSeconds: 3600, requireHumanReviewFor: ['research'] };
const request: TranslationRequest = { requestId: 'r1', contentId: 'm1', contentVersion: 1, sourceLocale: 'en', targetLocale: 'es', contentKind: 'message', text: 'Hello', protectedSpans: [], requesterId: 'u1' };

describe('language intelligence', () => {
  it('provides native names and right-to-left layout metadata', () => { expect(getLocaleMetadata('ar').direction).toBe('rtl'); expect(getLocaleMetadata('ja').nativeName).toBe('日本語'); });
  it('normalizes regional locales and safely falls back', () => { expect(normalizeLocale('es-MX')).toBe('es'); expect(normalizeLocale('pt-BR')).toBe('pt-BR'); expect(normalizeLocale('xx-YY')).toBe('en'); });
  it('negotiates best available locale', () => { expect(negotiateLocale(['en', 'pt-BR'], ['pt-PT', 'es-MX'])).toBe('pt-BR'); });
  it('does not translate same-language content or when disabled', () => { expect(shouldTranslate('es', 'es', prefs.translationMode)).toBe(false); expect(shouldTranslate('en', 'es', 'off')).toBe(false); });
  it('fails closed when external processing consent is absent', () => { expect(authorizeTranslation(request, policy, 'provider-a', false)).toEqual({ allowed: false, reason: 'sensitive_content_consent_required' }); });
  it('rejects providers outside the allowlist', () => { expect(authorizeTranslation(request, policy, 'unknown', true).allowed).toBe(false); });
  it('extracts and verifies protected code, links and citations', () => { const source = 'Read `foo()` at https://example.org [12]'; const protectedText = extractProtectedSpans(source); expect(protectedText.spans).toHaveLength(3); expect(verifyProtectedSpans(source, 'Lee `foo()` en https://example.org [12]', protectedText.spans)).toBe(true); });
  it('never fabricates a translation when no valid result exists', () => { const display = buildTranslationDisplay({ originalText: 'Hello', sourceLocale: 'en', targetLocale: 'es', showOriginal: true }); expect(display.translatedText).toBeUndefined(); expect(display.status).toBe('requested'); });
});
