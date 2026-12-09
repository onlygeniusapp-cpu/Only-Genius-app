import type { TranslationDisplay, TranslationResult, SupportedLocale } from './contracts';

export function buildTranslationDisplay(input: {
  originalText: string; sourceLocale: SupportedLocale | 'und'; targetLocale: SupportedLocale;
  result?: TranslationResult; showOriginal: boolean;
}): TranslationDisplay {
  if (input.sourceLocale === input.targetLocale) return {
    originalText: input.originalText, originalLocale: input.sourceLocale,
    targetLocale: input.targetLocale, status: 'not_needed', showOriginal: true,
  };
  const result = input.result;
  const valid = !!result && result.contentVersion > 0 && result.sourceLocale === input.sourceLocale && result.targetLocale === input.targetLocale;
  return {
    originalText: input.originalText, originalLocale: input.sourceLocale,
    translatedText: valid && result?.status === 'complete' ? result.translatedText : undefined,
    targetLocale: input.targetLocale,
    status: valid && result ? result.status : 'requested',
    quality: valid && result ? result.quality : undefined,
    showOriginal: input.showOriginal,
  };
}
