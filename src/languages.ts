export type AppLanguage =
  | 'english'
  | 'french'
  | 'german'
  | 'portuguese'
  | 'spanish';

export type NativeLanguageOption = {
  id: AppLanguage;
  label: string;
  flag: string;
};

export const NATIVE_LANGUAGE_OPTIONS: NativeLanguageOption[] = [
  { id: 'english', label: 'English', flag: '🇺🇸' },
  { id: 'french', label: 'French', flag: '🇫🇷' },
  { id: 'german', label: 'German', flag: '🇩🇪' },
  { id: 'portuguese', label: 'Portuguese', flag: '🇧🇷' },
  { id: 'spanish', label: 'Spanish', flag: '🇪🇸' },
];

export function languageLabel(id: string | null | undefined): string {
  return NATIVE_LANGUAGE_OPTIONS.find((o) => o.id === id)?.label ?? 'English';
}
