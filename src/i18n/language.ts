import { createContext, useContext } from 'react';
import { english } from './english';

export type Language = 'vi' | 'en';
type Variables = Record<string, string | number>;

export const languageStorageKey = 'careerconnect.language';

export function readLanguage(): Language {
  try { return window.localStorage.getItem(languageStorageKey) === 'en' ? 'en' : 'vi'; }
  catch { return 'vi'; }
}

export const LanguageContext = createContext({
  language: 'vi' as Language,
  changeLanguage: (_language: Language) => {},
});

export function translate(language: Language, source: string, variables?: Variables): string {
  const message = language === 'en' && Object.hasOwn(english, source) ? english[source] : source;
  return variables ? message.replace(/\{(\w+)\}/g, (token, key: string) =>
    Object.hasOwn(variables, key) ? String(variables[key]) : token) : message;
}

export function useLanguage() {
  const settings = useContext(LanguageContext);
  return {
    ...settings,
    locale: settings.language === 'en' ? 'en-US' : 'vi-VN',
    t: (source: string, variables?: Variables) => translate(settings.language, source, variables),
  };
}
