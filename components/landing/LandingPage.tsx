"use client";

import { Archive, CheckCircle2, LockKeyhole, Sparkles, Tag } from "lucide-react";
import Link from "next/link";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { LANGUAGES, type LanguageCode } from "@/lib/i18n";

export function LandingPage() {
  const { language, setLanguage, t } = useLanguage();
  const sampleNotes = [
    { title: t("landingSampleOneTitle"), body: t("landingSampleOneBody"), color: "#feefc3" },
    { title: t("landingSampleTwoTitle"), body: t("landingSampleTwoBody"), color: "#e6f4ea" },
    { title: t("landingSampleThreeTitle"), body: t("landingSampleThreeBody"), color: "#d2e3fc" },
    { title: t("landingSampleFourTitle"), body: t("landingSampleFourBody"), color: "#fce8e6" }
  ];

  return (
    <main className="min-h-screen bg-white text-[#202124]">
      <header className="fixed left-0 right-0 top-0 z-30 border-b border-white/70 bg-white/85 px-4 backdrop-blur md:px-8">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-xl font-semibold text-[#3c4043]">
            <span className="grid h-9 w-9 place-items-center rounded bg-[#fbbc04] font-bold text-white">
              C
            </span>
            Clipora
          </Link>
          <nav className="flex items-center gap-2">
            <select
              aria-label="Language"
              value={language}
              className="hidden h-10 rounded-lg border border-[#dadce0] bg-white px-2 text-sm text-[#3c4043] outline-none transition focus:border-[#1a73e8] sm:block"
              onChange={(event) => setLanguage(event.target.value as LanguageCode)}
            >
              {LANGUAGES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))}
            </select>
            <Link
              href="/auth/login"
              className="rounded-full px-4 py-2 text-sm font-semibold text-[#1a73e8] transition hover:bg-[#e8f0fe]"
            >
              {t("landingSignIn")}
            </Link>
            <Link
              href="/auth/register"
              className="rounded-full bg-[#1a73e8] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1558b0]"
            >
              {t("landingRegister")}
            </Link>
          </nav>
        </div>
      </header>

      <section className="relative flex min-h-[92vh] items-center overflow-hidden px-4 pb-20 pt-28 md:px-8">
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#fff_0%,#f8fafd_56%,#fff_100%)]" />
        <div className="absolute inset-x-0 top-24 mx-auto grid max-w-5xl grid-cols-2 gap-4 opacity-45 sm:grid-cols-4">
          {sampleNotes.map((note, index) => (
            <div
              key={note.title}
              className="min-h-40 rounded-lg border border-black/10 p-4 shadow-sm"
              style={{
                backgroundColor: note.color,
                transform: `translateY(${index % 2 === 0 ? 18 : 68}px) rotate(${index % 2 === 0 ? -2 : 2}deg)`
              }}
            >
              <p className="text-sm font-semibold">{note.title}</p>
              <p className="mt-3 text-sm leading-6 text-[#3c4043]">{note.body}</p>
            </div>
          ))}
        </div>

        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#dadce0] bg-white/80 px-3 py-1 text-sm text-[#5f6368] shadow-sm">
            <Sparkles size={16} />
            {t("landingEyebrow")}
          </div>
          <h1 className="text-4xl font-semibold leading-tight text-[#202124] md:text-6xl">
            {t("landingHeadline")}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-[#5f6368] md:text-lg">
            {t("landingSubtitle")}
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/auth/register"
              className="w-full rounded-full bg-[#1a73e8] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#1558b0] sm:w-auto"
            >
              {t("landingPrimaryCta")}
            </Link>
            <Link
              href="/auth/login"
              className="w-full rounded-full border border-[#dadce0] bg-white px-6 py-3 text-sm font-semibold text-[#3c4043] transition hover:bg-[#f8fafd] sm:w-auto"
            >
              {t("landingSecondaryCta")}
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t border-[#e0e0e0] px-4 py-12 md:px-8">
        <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-[#e0e0e0] p-5">
            <CheckCircle2 className="mb-4 text-[#188038]" size={24} />
            <h2 className="font-semibold">{t("landingFeatureOneTitle")}</h2>
            <p className="mt-2 text-sm leading-6 text-[#5f6368]">
              {t("landingFeatureOneBody")}
            </p>
          </div>
          <div className="rounded-lg border border-[#e0e0e0] p-5">
            <Tag className="mb-4 text-[#b06000]" size={24} />
            <h2 className="font-semibold">{t("landingFeatureTwoTitle")}</h2>
            <p className="mt-2 text-sm leading-6 text-[#5f6368]">
              {t("landingFeatureTwoBody")}
            </p>
          </div>
          <div className="rounded-lg border border-[#e0e0e0] p-5">
            <LockKeyhole className="mb-4 text-[#1a73e8]" size={24} />
            <h2 className="font-semibold">{t("landingFeatureThreeTitle")}</h2>
            <p className="mt-2 text-sm leading-6 text-[#5f6368]">
              {t("landingFeatureThreeBody")}
            </p>
          </div>
        </div>
      </section>

      <section className="px-4 pb-14 md:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-5 border-t border-[#e0e0e0] pt-10 md:flex-row md:items-center">
          <div>
            <Archive className="mb-3 text-[#5f6368]" size={22} />
            <h2 className="text-2xl font-semibold">{t("landingFooterTitle")}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#5f6368]">
              {t("landingFooterBody")}
            </p>
          </div>
          <Link
            href="/auth/register"
            className="rounded-full bg-[#202124] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#3c4043]"
          >
            {t("landingFooterCta")}
          </Link>
        </div>
      </section>
    </main>
  );
}
