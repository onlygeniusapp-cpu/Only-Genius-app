import type { LanguagePreferences, SupportedLocale, TranslationPolicy, TranslationRequest } from './contracts';
import { SUPPORTED_LOCALES } from './contracts';

export function isSupportedLocale(value: string): value is SupportedLocale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function normalizeLocale(input: string | null | undefined, fallback: SupportedLocale = 'en'): SupportedLocale {
  if (!input) return fallback;
  try {
    const canonical = Intl.getCanonicalLocales(input.replace('_', '-'))[0];
    if (!canonical) return fallback;
    if (canonical === 'pt-BR' || canonical === 'pt-PT' || canonical === 'zh-CN' || canonical === 'zh-TW') return canonical;
    const exact = SUPPORTED_LOCALES.find((locale) => locale.toLowerCase() === canonical.toLowerCase());
    if (exact) return exact;
    const base = canonical.split('-')[0];
    return SUPPORTED_LOCALES.find((locale) => locale.toLowerCase() === base) ?? fallback;
  } catch { return fallback; }
}

export function negotiateLocale(available: readonly SupportedLocale[], requested: readonly string[], fallback: SupportedLocale = 'en'): SupportedLocale {
  for (const candidate of requested) {
    const normalized = normalizeLocale(candidate, fallback);
    if (available.includes(normalized)) return normalized;
    const base = normalized.split('-')[0];
    const regional = available.find((locale) => locale.split('-')[0] === base);
    if (regional) return regional;
  }
  return available.includes(fallback) ? fallback : available[0] ?? fallback;
}

export function shouldTranslate(source: SupportedLocale | 'und', target: SupportedLocale, mode: LanguagePreferences['translationMode']): boolean {
  if (mode === 'off' || source === target) return false;
  if (source !== 'und' && source.split('-')[0] === target.split('-')[0]) return false;
  return true;
}

export function authorizeTranslation(request: TranslationRequest, policy: TranslationPolicy, providerKey: string, hasSensitiveConsent: boolean): { allowed: boolean; reason?: string } {
  if (!policy.enabled) return { allowed: false, reason: 'translation_disabled' };
  if (!policy.allowedProviders.includes(providerKey)) return { allowed: false, reason: 'provider_not_allowed' };
  if (!policy.allowExternalProcessing) return { allowed: false, reason: 'external_processing_disabled' };
  if (request.text.length === 0 || request.text.length > policy.maxCharacters) return { allowed: false, reason: 'content_length_out_of_policy' };
  if (policy.requireConsentForSensitiveContent && !hasSensitiveConsent) return { allowed: false, reason: 'sensitive_content_consent_required' };
  return { allowed: true };
}
