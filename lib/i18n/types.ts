import type { en } from "@/lib/i18n/locales/en";

export type TranslationKey = keyof typeof en;

export type TranslationDictionary = Record<TranslationKey, string>;
