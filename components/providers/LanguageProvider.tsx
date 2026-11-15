"use client";

import { createContext, useContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  loadTranslations,
  type TranslationDictionary,
  type LanguageCode,
  type TranslationKey
} from "@/lib/i18n";

type LanguageContextValue = {
  language: LanguageCode;
  setLanguage: (language: LanguageCode) => void;
  t: (key: TranslationKey) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({
  children,
  initialLanguage,
  initialTranslations
}: {
  children: React.ReactNode;
  initialLanguage: LanguageCode;
  initialTranslations: TranslationDictionary;
}) {
  const [{ language, dictionary }, setLocale] = useState({
    language: initialLanguage,
    dictionary: initialTranslations
  });
  const latestRequest = useRef(0);

  useEffect(() => {
    window.localStorage.setItem("keep-notes-language", language);
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((nextLanguage: LanguageCode) => {
    const request = ++latestRequest.current;
    void loadTranslations(nextLanguage).then((nextDictionary) => {
      if (request !== latestRequest.current) return;
      document.cookie = `keep-notes-language=${nextLanguage}; path=/; max-age=31536000; samesite=lax`;
      setLocale({ language: nextLanguage, dictionary: nextDictionary });
    }).catch(() => {
      // Keep the current language if the requested dictionary cannot be loaded.
    });
  }, []);

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      t: (key: TranslationKey) => dictionary[key]
    }),
    [dictionary, language, setLanguage]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }
  return context;
}
