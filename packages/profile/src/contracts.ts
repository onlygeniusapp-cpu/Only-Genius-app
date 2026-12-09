export type Locale = 'es-MX' | 'en-US';
export type ThemePreference = 'dark' | 'light' | 'system';
export type LearningPreference = 'visual' | 'conversational' | 'practical' | 'reading' | 'mixed';

export interface PersonalProfile {
  displayName: string;
  handle: string | null;
  bio: string;
}

export interface PersonalPreferences {
  locale: Locale;
  timezone: string;
  theme: ThemePreference;
  learningStyle: LearningPreference;
  reducedMotion: boolean;
  captionsEnabled: boolean;
  profileVisibility: 'private' | 'community';
}

export function validateProfile(input: PersonalProfile): string[] {
  const errors: string[] = [];
  if (input.displayName.trim().length < 2 || input.displayName.trim().length > 80) errors.push('displayName');
  if (input.handle && !/^[a-zA-Z0-9_]{3,30}$/.test(input.handle)) errors.push('handle');
  if (input.bio.length > 280) errors.push('bio');
  return errors;
}
