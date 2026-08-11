"use client";

import {
  Archive,
  ArrowRight,
  BookOpenText,
  Check,
  CheckCircle2,
  Lightbulb,
  LockKeyhole,
  Menu,
  Search,
  Sparkles,
  Tag
} from "lucide-react";
import Link from "next/link";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { Brand } from "@/components/ui/Brand";
import { LANGUAGES, type LanguageCode } from "@/lib/i18n";

export function LandingPage() {
  const { language, setLanguage, t } = useLanguage();
  const sampleNotes = [
    { title: t("landingSampleOneTitle"), body: t("landingSampleOneBody"), color: "#feefc3" },
    { title: t("landingSampleTwoTitle"), body: t("landingSampleTwoBody"), color: "#e6f4ea" },
    { title: t("landingSampleThreeTitle"), body: t("landingSampleThreeBody"), color: "#d2e3fc" },
    { title: t("landingSampleFourTitle"), body: t("landingSampleFourBody"), color: "#fce8e6" }
  ];

  const features = [
    {
      icon: CheckCircle2,
      title: t("landingFeatureOneTitle"),
      body: t("landingFeatureOneBody"),
      iconClass: "bg-[#e6f4ea] text-[#188038]",
      accentClass: "from-[#e6f4ea]"
    },
    {
      icon: Tag,
      title: t("landingFeatureTwoTitle"),
      body: t("landingFeatureTwoBody"),
      iconClass: "bg-[#fef7e0] text-[#b06000]",
      accentClass: "from-[#fef7e0]"
    },
    {
      icon: LockKeyhole,
      title: t("landingFeatureThreeTitle"),
      body: t("landingFeatureThreeBody"),
      iconClass: "bg-[#e8f0fe] text-[#1a73e8]",
      accentClass: "from-[#e8f0fe]"
    },
    {
      icon: BookOpenText,
      title: t("landingFeatureFourTitle"),
      body: t("landingFeatureFourBody"),
      iconClass: "bg-[#f3e8fd] text-[#7e57c2]",
      accentClass: "from-[#f3e8fd]"
    }
  ];

  return (
    <main className="min-h-screen overflow-hidden bg-white text-[#202124]">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-[#e8eaed] bg-white/90 px-4 backdrop-blur-xl md:px-8">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between">
          <Link href="/" className="text-xl font-semibold text-[#3c4043]">
            <Brand hideNameOnMobile />
          </Link>
          <nav className="flex items-center gap-1.5 sm:gap-2">
            <Link href="/pricing" className="hidden rounded-full px-3 py-2 text-sm font-medium text-[#3c4043] hover:bg-[#f1f3f4] md:block">{t("navPricing")}</Link>
            <Link href="/docs" className="hidden rounded-full px-3 py-2 text-sm font-medium text-[#3c4043] hover:bg-[#f1f3f4] md:block">{t("navDocs")}</Link>
            <Link
              href="/auth/login"
              className="hidden rounded-full px-4 py-2 text-sm font-semibold text-[#3c4043] transition hover:bg-[#f1f3f4] sm:block"
            >
              {t("landingSignIn")}
            </Link>
            <Link
              href="/auth/register"
              className="rounded-full bg-[#202124] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3c4043]"
            >
              {t("landingRegister")}
            </Link>
            <select
              aria-label="Language"
              value={language}
              className="h-10 w-16 rounded-full border border-[#dadce0] bg-white px-2 text-sm text-[#3c4043] outline-none transition focus:border-[#f9ab00] sm:w-auto sm:px-3 sm:[field-sizing:content]"
              onChange={(event) => setLanguage(event.target.value as LanguageCode)}
            >
              {LANGUAGES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))}
            </select>
          </nav>
        </div>
      </header>

      <section className="relative isolate px-4 pb-20 pt-28 md:px-8 md:pb-28 md:pt-36">
        <div className="absolute inset-0 -z-20 bg-[radial-gradient(circle_at_12%_20%,#fff6d8_0,transparent_32%),radial-gradient(circle_at_88%_32%,#e8f0fe_0,transparent_28%),linear-gradient(180deg,#fff_0%,#f8fafd_100%)]" />
        <div className="absolute left-1/2 top-24 -z-10 h-[520px] w-[520px] -translate-x-1/2 rounded-full border border-white/60 bg-white/20 blur-3xl" />

        <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[0.88fr_1.12fr] lg:gap-16">
          <div className="relative z-10 max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#e3e6e8] bg-white/80 px-3.5 py-2 text-sm font-medium text-[#5f6368] shadow-sm backdrop-blur">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-[#feefc3] text-[#b06000]">
                <Sparkles size={14} />
              </span>
              {t("landingEyebrow")}
            </div>
            <h1 className="max-w-xl text-4xl font-semibold leading-[1.08] tracking-[-0.045em] text-[#202124] sm:text-5xl md:text-6xl lg:text-[4.25rem]">
              {t("landingHeadline")}
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-[#5f6368] md:text-lg md:leading-8">
              {t("landingSubtitle")}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/auth/register"
                className="group inline-flex items-center justify-center gap-2 rounded-full bg-[#fbbc04] px-6 py-3.5 text-sm font-semibold text-[#202124] shadow-[0_8px_24px_rgba(251,188,4,0.25)] transition hover:-translate-y-0.5 hover:bg-[#f9ab00]"
              >
                {t("landingPrimaryCta")}
                <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/auth/login"
                className="inline-flex items-center justify-center rounded-full border border-[#dadce0] bg-white/80 px-6 py-3.5 text-sm font-semibold text-[#3c4043] shadow-sm transition hover:-translate-y-0.5 hover:bg-white"
              >
                {t("landingSecondaryCta")}
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#5f6368]">
              {features.map((feature) => (
                <span key={feature.title} className="inline-flex items-center gap-1.5">
                  <Check size={15} className="text-[#188038]" />
                  {feature.title}
                </span>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-3xl lg:mx-0">
            <div className="relative overflow-hidden rounded-[1.6rem] border border-[#dfe3e7] bg-white shadow-[0_32px_90px_rgba(60,64,67,0.18),0_4px_12px_rgba(60,64,67,0.08)]">
              <div className="flex h-12 items-center gap-2 border-b border-[#e8eaed] bg-[#fafbfc] px-4">
                <span className="h-2.5 w-2.5 rounded-full bg-[#f28b82]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#fdd663]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#81c995]" />
                <div className="mx-auto flex h-7 w-2/5 items-center justify-center rounded-full bg-[#eef1f4]">
                  <span className="h-1.5 w-1/2 rounded-full bg-[#c9cdd2]" />
                </div>
              </div>
              <div className="flex min-h-[420px] bg-white sm:min-h-[470px]">
                <aside className="hidden w-16 shrink-0 border-r border-[#eef0f2] bg-[#fbfcfd] py-5 sm:block">
                  <Menu size={18} className="mx-auto mb-7 text-[#80868b]" />
                  <div className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-full bg-[#feefc3] text-[#b06000]">
                    <Lightbulb size={18} />
                  </div>
                  <div className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-full text-[#80868b]">
                    <Archive size={18} />
                  </div>
                  <div className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-full text-[#80868b]">
                    <BookOpenText size={18} />
                  </div>
                  <div className="mx-auto grid h-10 w-10 place-items-center rounded-full text-[#80868b]">
                    <Tag size={18} />
                  </div>
                </aside>
                <div className="min-w-0 flex-1 p-4 sm:p-6">
                  <div className="mb-5 flex h-11 items-center gap-3 rounded-xl bg-[#f1f3f4] px-4 text-sm text-[#80868b]">
                    <Search size={17} />
                    {t("search")}
                  </div>
                  <div className="mb-5 flex h-12 items-center justify-between rounded-xl border border-[#dadce0] bg-white px-4 text-sm text-[#5f6368] shadow-keep">
                    {t("takeNote")}
                    <div className="flex items-center gap-3 text-[#80868b]">
                      <CheckCircle2 size={18} />
                      <Tag size={18} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 items-start gap-3 sm:gap-4">
                    {sampleNotes.map((note, index) => (
                      <div
                        key={note.title}
                        className="keep-colored-surface rounded-xl border border-black/10 p-3.5 shadow-[0_1px_2px_rgba(60,64,67,0.08)] sm:p-4"
                        style={{
                          backgroundColor: note.color,
                          marginTop: index === 1 || index === 3 ? "18px" : undefined
                        }}
                      >
                        <p className="text-sm font-semibold text-[#202124]">{note.title}</p>
                        <p className="mt-2 text-xs leading-5 text-[#5f6368] sm:text-sm sm:leading-6">
                          {note.body}
                        </p>
                        {index === 0 ? (
                          <div className="mt-3 space-y-2 border-t border-black/10 pt-3">
                            {[0, 1].map((item) => (
                              <span key={item} className="flex items-center gap-2">
                                <span className="h-3 w-3 rounded-sm border border-[#80868b]" />
                                <span className="h-1.5 flex-1 rounded-full bg-black/10" />
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[#edf0f2] bg-[#fbfcfd] px-4 py-20 md:px-8 md:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#feefc3] text-[#b06000]">
              <Sparkles size={20} />
            </span>
            <h2 className="text-3xl font-semibold tracking-[-0.03em] text-[#202124] md:text-4xl">
              {t("landingFeaturesTitle")}
            </h2>
            <p className="mt-4 text-base leading-7 text-[#5f6368]">{t("landingFeaturesBody")}</p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className={`group relative overflow-hidden rounded-2xl border border-[#e3e6e8] bg-gradient-to-br ${feature.accentClass} via-white to-white p-6 shadow-[0_8px_28px_rgba(60,64,67,0.06)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_16px_38px_rgba(60,64,67,0.11)] md:p-7`}
                >
                  <div className={`mb-8 grid h-12 w-12 place-items-center rounded-2xl ${feature.iconClass}`}>
                    <Icon size={23} />
                  </div>
                  <h3 className="text-xl font-semibold tracking-[-0.02em]">{feature.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-[#5f6368]">{feature.body}</p>
                  <div className="mt-7 h-1 w-10 rounded-full bg-[#202124]/10 transition-all duration-200 group-hover:w-16 group-hover:bg-[#fbbc04]" />
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="px-4 py-16 md:px-8 md:py-20">
        <div className="relative mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 overflow-hidden rounded-[1.75rem] border border-[#f4d875] bg-[linear-gradient(135deg,#fff8dc_0%,#feefc3_52%,#fff4c4_100%)] px-6 py-10 shadow-[0_16px_50px_rgba(180,120,0,0.10)] md:flex-row md:items-center md:px-10 md:py-12">
          <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full border-[36px] border-white/30" />
          <div className="relative max-w-2xl">
            <Archive className="mb-4 text-[#b06000]" size={24} />
            <h2 className="text-2xl font-semibold tracking-[-0.025em] md:text-3xl">
              {t("landingFooterTitle")}
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#5f6368] md:text-base">
              {t("landingFooterBody")}
            </p>
          </div>
          <Link
            href="/auth/register"
            className="group relative inline-flex shrink-0 items-center gap-2 rounded-full bg-[#202124] px-6 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-[#3c4043]"
          >
            {t("landingFooterCta")}
            <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-[#e8eaed] px-4 py-7 md:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <Brand className="text-lg font-semibold text-[#3c4043]" markClassName="h-8 w-8" />
          <div className="flex items-center gap-2 text-sm font-medium">
            <Link href="/auth/login" className="rounded-full px-4 py-2 text-[#5f6368] hover:bg-[#f1f3f4]">
              {t("landingSignIn")}
            </Link>
            <Link href="/auth/register" className="rounded-full px-4 py-2 text-[#202124] hover:bg-[#feefc3]">
              {t("landingRegister")}
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
