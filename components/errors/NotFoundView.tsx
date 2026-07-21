"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { Brand } from "@/components/ui/Brand";

type NotFoundViewProps = {
  isAuthenticated: boolean;
};

export function NotFoundView({ isAuthenticated }: NotFoundViewProps) {
  const { t } = useLanguage();

  if (isAuthenticated) {
    return (
      <div className="grid min-h-[360px] place-items-center px-4 text-center">
        <div>
          <p className="text-7xl font-semibold tracking-[-0.06em] text-[#fbbc04]">404</p>
          <h1 className="mt-2 text-2xl font-semibold text-[#202124]">{t("notFound")}</h1>
          <p className="mt-2 text-sm text-[#5f6368]">{t("pageNotFoundBody")}</p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#fbbc04] px-5 py-2.5 text-sm font-semibold text-[#202124] transition hover:bg-[#f9ab00]"
          >
            <ArrowLeft size={17} />
            {t("backToNotes")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[radial-gradient(circle_at_50%_20%,#fff6d8_0,transparent_35%),linear-gradient(180deg,#fff_0%,#f8fafd_100%)]">
      <header className="border-b border-[#e8eaed] bg-white/85 px-4 backdrop-blur-xl md:px-8">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between">
          <Link href="/" aria-label={t("appTitle")}>
            <Brand className="text-xl font-semibold text-[#3c4043]" />
          </Link>
          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/auth/login"
              className="rounded-full px-4 py-2 text-sm font-semibold text-[#3c4043] transition hover:bg-[#f1f3f4]"
            >
              {t("landingSignIn")}
            </Link>
            <Link
              href="/auth/register"
              className="rounded-full bg-[#202124] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3c4043]"
            >
              {t("landingRegister")}
            </Link>
          </div>
        </div>
      </header>
      <main className="grid flex-1 place-items-center px-4 py-16 text-center">
        <div className="max-w-md">
          <p className="text-8xl font-semibold tracking-[-0.07em] text-[#fbbc04] sm:text-9xl">404</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-[#202124]">
            {t("notFound")}
          </h1>
          <p className="mx-auto mt-3 max-w-sm leading-7 text-[#5f6368]">{t("pageNotFoundBody")}</p>
          <Link
            href="/"
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#fbbc04] px-6 py-3 text-sm font-semibold text-[#202124] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#f9ab00]"
          >
            <ArrowLeft size={17} />
            {t("backToHome")}
          </Link>
        </div>
      </main>
    </div>
  );
}
