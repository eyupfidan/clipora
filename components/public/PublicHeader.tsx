"use client";

import Link from "next/link";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { Brand } from "@/components/ui/Brand";
import { LANGUAGES, type LanguageCode } from "@/lib/i18n";

export function PublicHeader() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <header className="sticky top-0 z-40 border-b border-[#e8eaed] bg-white/90 px-4 backdrop-blur-xl md:px-8">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3">
        <Link href="/" className="text-xl font-semibold text-[#3c4043]">
          <Brand hideNameOnMobile />
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          <Link href="/pricing" className="rounded-full px-3 py-2 text-sm font-medium text-[#3c4043] hover:bg-[#f1f3f4]">
            {t("navPricing")}
          </Link>
          <Link href="/docs" className="rounded-full px-3 py-2 text-sm font-medium text-[#3c4043] hover:bg-[#f1f3f4]">
            {t("navDocs")}
          </Link>
          <Link href="/auth/login" className="hidden rounded-full px-3 py-2 text-sm font-medium text-[#3c4043] hover:bg-[#f1f3f4] md:block">
            {t("landingSignIn")}
          </Link>
          <Link href="/auth/register" className="hidden rounded-full bg-[#202124] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3c4043] sm:block">
            {t("landingRegister")}
          </Link>
          <select
            aria-label="Language"
            value={language}
            className="h-10 w-14 rounded-full border border-[#dadce0] bg-white px-2 text-sm outline-none focus:border-[#f9ab00] sm:w-auto sm:[field-sizing:content]"
            onChange={(event) => setLanguage(event.target.value as LanguageCode)}
          >
            {LANGUAGES.map((item) => (
              <option key={item.code} value={item.code}>{item.name}</option>
            ))}
          </select>
        </nav>
      </div>
    </header>
  );
}

export function PublicFooter() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-[#e8eaed] px-4 py-7 md:px-8">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
        <Brand className="text-lg font-semibold text-[#3c4043]" markClassName="h-8 w-8" />
        <nav className="flex items-center gap-1 text-sm font-medium text-[#5f6368]">
          <Link href="/pricing" className="rounded-full px-3 py-2 hover:bg-[#f1f3f4]">{t("navPricing")}</Link>
          <Link href="/docs" className="rounded-full px-3 py-2 hover:bg-[#f1f3f4]">{t("navDocs")}</Link>
          <Link href="/auth/login" className="rounded-full px-3 py-2 hover:bg-[#f1f3f4]">{t("landingSignIn")}</Link>
        </nav>
      </div>
    </footer>
  );
}
