import type { SupportedLocale } from './contracts';

export interface LocaleMetadata {
  code: SupportedLocale;
  nativeName: string;
  englishName: string;
  direction: 'ltr' | 'rtl';
  script: string;
}

export const LOCALE_REGISTRY: readonly LocaleMetadata[] = [
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic', direction: 'rtl', script: 'Arab' },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bengali', direction: 'ltr', script: 'Beng' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German', direction: 'ltr', script: 'Latn' },
  { code: 'en', nativeName: 'English', englishName: 'English', direction: 'ltr', script: 'Latn' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', direction: 'ltr', script: 'Latn' },
  { code: 'fa', nativeName: 'فارسی', englishName: 'Persian', direction: 'rtl', script: 'Arab' },
  { code: 'fr', nativeName: 'Français', englishName: 'French', direction: 'ltr', script: 'Latn' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', direction: 'ltr', script: 'Deva' },
  { code: 'id', nativeName: 'Bahasa Indonesia', englishName: 'Indonesian', direction: 'ltr', script: 'Latn' },
  { code: 'it', nativeName: 'Italiano', englishName: 'Italian', direction: 'ltr', script: 'Latn' },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese', direction: 'ltr', script: 'Jpan' },
  { code: 'ko', nativeName: '한국어', englishName: 'Korean', direction: 'ltr', script: 'Kore' },
  { code: 'mr', nativeName: 'मराठी', englishName: 'Marathi', direction: 'ltr', script: 'Deva' },
  { code: 'nl', nativeName: 'Nederlands', englishName: 'Dutch', direction: 'ltr', script: 'Latn' },
  { code: 'pl', nativeName: 'Polski', englishName: 'Polish', direction: 'ltr', script: 'Latn' },
  { code: 'pt-BR', nativeName: 'Português (Brasil)', englishName: 'Brazilian Portuguese', direction: 'ltr', script: 'Latn' },
  { code: 'pt-PT', nativeName: 'Português (Portugal)', englishName: 'European Portuguese', direction: 'ltr', script: 'Latn' },
  { code: 'ru', nativeName: 'Русский', englishName: 'Russian', direction: 'ltr', script: 'Cyrl' },
  { code: 'sw', nativeName: 'Kiswahili', englishName: 'Swahili', direction: 'ltr', script: 'Latn' },
  { code: 'th', nativeName: 'ไทย', englishName: 'Thai', direction: 'ltr', script: 'Thai' },
  { code: 'tr', nativeName: 'Türkçe', englishName: 'Turkish', direction: 'ltr', script: 'Latn' },
  { code: 'uk', nativeName: 'Українська', englishName: 'Ukrainian', direction: 'ltr', script: 'Cyrl' },
  { code: 'ur', nativeName: 'اردو', englishName: 'Urdu', direction: 'rtl', script: 'Arab' },
  { code: 'vi', nativeName: 'Tiếng Việt', englishName: 'Vietnamese', direction: 'ltr', script: 'Latn' },
  { code: 'zh-CN', nativeName: '简体中文', englishName: 'Simplified Chinese', direction: 'ltr', script: 'Hans' },
  { code: 'zh-TW', nativeName: '繁體中文', englishName: 'Traditional Chinese', direction: 'ltr', script: 'Hant' },
] as const;

export function getLocaleMetadata(locale: SupportedLocale): LocaleMetadata {
  const metadata = LOCALE_REGISTRY.find((item) => item.code === locale);
  if (!metadata) throw new Error(`Unsupported locale: ${locale}`);
  return metadata;
}
