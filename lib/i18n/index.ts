import type { TranslationDictionary } from "@/lib/i18n/types";

export const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "tr", name: "Türkçe" },
  { code: "es", name: "Español" },
  { code: "fr", name: "Français" },
  { code: "de", name: "Deutsch" },
  { code: "ar", name: "العربية" },
  { code: "hi", name: "हिन्दी" },
  { code: "zh", name: "中文" },
  { code: "pt", name: "Português" },
  { code: "ru", name: "Русский" }
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];

export const DEFAULT_LANGUAGE: LanguageCode = "en";

const localeLoaders = {
  en: () => import("@/lib/i18n/locales/en").then((module) => module.en),
  tr: () => import("@/lib/i18n/locales/tr").then((module) => module.tr),
  es: () => import("@/lib/i18n/locales/es").then((module) => module.es),
  fr: () => import("@/lib/i18n/locales/fr").then((module) => module.fr),
  de: () => import("@/lib/i18n/locales/de").then((module) => module.de),
  ar: () => import("@/lib/i18n/locales/ar").then((module) => module.ar),
  hi: () => import("@/lib/i18n/locales/hi").then((module) => module.hi),
  zh: () => import("@/lib/i18n/locales/zh").then((module) => module.zh),
  pt: () => import("@/lib/i18n/locales/pt").then((module) => module.pt),
  ru: () => import("@/lib/i18n/locales/ru").then((module) => module.ru),
} satisfies Record<LanguageCode, () => Promise<TranslationDictionary>>;

export async function loadTranslations(language: LanguageCode): Promise<TranslationDictionary> {
  return localeLoaders[language]();
}

export type { TranslationDictionary, TranslationKey } from "@/lib/i18n/types";
