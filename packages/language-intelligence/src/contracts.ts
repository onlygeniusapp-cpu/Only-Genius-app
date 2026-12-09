export const SUPPORTED_LOCALES = [
  'ar','bn','de','en','es','fa','fr','hi','id','it','ja','ko','mr','nl','pl','pt-BR','pt-PT','ru','sw','th','tr','uk','ur','vi','zh-CN','zh-TW'
] as const;
export type SupportedLocale = typeof SUPPORTED_LOCALES[number];
export type TranslationStatus = 'requested' | 'processing' | 'complete' | 'failed' | 'needs_review';
export type TranslationQuality = 'machine' | 'reviewed' | 'human';
export type ContentKind = 'message' | 'document' | 'lesson' | 'research' | 'interface' | 'caption' | 'transcript';
export type TranslationMode = 'off' | 'on_demand' | 'automatic';

export interface LanguagePreferences {
  interfaceLocale: SupportedLocale;
  preferredContentLocale: SupportedLocale;
  additionalLocales: SupportedLocale[];
  translationMode: TranslationMode;
  showOriginalByDefault: boolean;
  preserveTechnicalTerms: boolean;
}

export interface ProtectedSpan {
  kind: 'code' | 'url' | 'citation' | 'identifier' | 'formula' | 'glossary_term';
  start: number;
  end: number;
  value: string;
}

export interface TranslationRequest {
  requestId: string;
  contentId: string;
  contentVersion: number;
  sourceLocale: SupportedLocale | 'und';
  targetLocale: SupportedLocale;
  contentKind: ContentKind;
  text: string;
  protectedSpans: ProtectedSpan[];
  glossaryId?: string;
  contextSummary?: string;
  requesterId: string;
}

export interface TranslationResult {
  requestId: string;
  contentId: string;
  contentVersion: number;
  sourceLocale: SupportedLocale | 'und';
  targetLocale: SupportedLocale;
  translatedText: string;
  status: TranslationStatus;
  quality: TranslationQuality;
  providerKey: string;
  modelKey?: string;
  createdAt: string;
  warnings: string[];
  protectedSpansRestored: boolean;
}

export interface TranslationProviderCapabilities {
  providerKey: string;
  supportedPairs: Array<{ source: SupportedLocale | '*'; target: SupportedLocale }>;
  supportsGlossaries: boolean;
  supportsContext: boolean;
  supportsStructuredContent: boolean;
  dataResidency?: string[];
}

export interface TranslationProvider {
  readonly capabilities: TranslationProviderCapabilities;
  translate(request: TranslationRequest): Promise<TranslationResult>;
}

export interface TranslationPolicy {
  enabled: boolean;
  allowedProviders: string[];
  allowExternalProcessing: boolean;
  requireConsentForSensitiveContent: boolean;
  maxCharacters: number;
  cacheTtlSeconds: number;
  requireHumanReviewFor: ContentKind[];
}

export interface TranslationDisplay {
  originalText: string;
  originalLocale: SupportedLocale | 'und';
  translatedText?: string;
  targetLocale: SupportedLocale;
  status: TranslationStatus | 'not_needed';
  quality?: TranslationQuality;
  showOriginal: boolean;
}
