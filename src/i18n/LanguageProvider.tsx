import { useEffect, useState, type ReactNode } from 'react';
import { LanguageContext, languageStorageKey, readLanguage, type Language } from './language';

export default function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(readLanguage);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === languageStorageKey || event.key === null) setLanguage(readLanguage());
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  function changeLanguage(value: Language) {
    setLanguage(value);
    try { window.localStorage.setItem(languageStorageKey, value); }
    catch { /* The setting remains active for this visit if storage is unavailable. */ }
  }

  return <LanguageContext.Provider value={{ language, changeLanguage }}>{children}</LanguageContext.Provider>;
}
