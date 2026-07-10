import { ar } from "@/lib/i18n/locales/ar";
import { de } from "@/lib/i18n/locales/de";
import { en } from "@/lib/i18n/locales/en";
import { es } from "@/lib/i18n/locales/es";
import { fr } from "@/lib/i18n/locales/fr";
import { hi } from "@/lib/i18n/locales/hi";
import { pt } from "@/lib/i18n/locales/pt";
import { ru } from "@/lib/i18n/locales/ru";
import { tr } from "@/lib/i18n/locales/tr";
import { zh } from "@/lib/i18n/locales/zh";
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

export const translations = {
  en,
  tr,
  es,
  fr,
  de,
  ar,
  hi,
  zh,
  pt,
  ru
} satisfies Record<LanguageCode, TranslationDictionary>;

export type { TranslationDictionary, TranslationKey } from "@/lib/i18n/types";
