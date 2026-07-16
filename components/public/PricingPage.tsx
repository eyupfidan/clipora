"use client";

import { ArrowRight, Check, Cloud, Server, Sparkles } from "lucide-react";
import Link from "next/link";
import { PublicFooter, PublicHeader } from "@/components/public/PublicHeader";
import { useLanguage } from "@/components/providers/LanguageProvider";

export function PricingPage() {
  const { t } = useLanguage();
  const selfHostedFeatures = ["pricingOwnServer", "pricingAllFeatures", "pricingUpdates", "pricingCommunity"] as const;
  const managedFeatures = ["pricingManagedInfra", "pricingBackups", "pricingAllFeatures", "pricingPrioritySupport"] as const;

  return (
    <div className="min-h-screen bg-white text-[#202124]">
      <PublicHeader />
      <main>
        <section className="relative overflow-hidden px-4 pb-14 pt-16 text-center md:px-8 md:pb-20 md:pt-24">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_0%,#fff4c4_0,transparent_38%),linear-gradient(180deg,#fff_0%,#f8fafd_100%)]" />
          <div className="mx-auto max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#e3e6e8] bg-white px-3.5 py-2 text-sm font-medium text-[#5f6368] shadow-sm">
              <Sparkles size={15} className="text-[#b06000]" />
              {t("pricingEyebrow")}
            </span>
            <h1 className="mt-6 text-4xl font-semibold tracking-[-0.045em] md:text-6xl">{t("pricingTitle")}</h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-[#5f6368] md:text-lg">{t("pricingSubtitle")}</p>
          </div>
        </section>

        <section className="px-4 pb-20 md:px-8 md:pb-28">
          <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-2">
            <article className="flex flex-col rounded-[1.75rem] border border-[#dadce0] bg-white p-6 shadow-[0_14px_50px_rgba(60,64,67,0.08)] md:p-8">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#e8f0fe] text-[#1a73e8]"><Server size={23} /></div>
              <h2 className="mt-7 text-2xl font-semibold">{t("pricingSelfHosted")}</h2>
              <p className="mt-2 min-h-12 text-sm leading-6 text-[#5f6368]">{t("pricingSelfHostedDesc")}</p>
              <div className="mt-7 flex items-end gap-2 border-b border-[#e8eaed] pb-7">
                <span className="text-5xl font-semibold tracking-[-0.05em]">€0</span>
                <span className="pb-1 text-sm text-[#5f6368]">{t("pricingForever")}</span>
              </div>
              <p className="mt-7 text-sm font-semibold">{t("pricingIncludes")}</p>
              <ul className="mt-4 flex-1 space-y-3">
                {selfHostedFeatures.map((key) => <Feature key={key} text={t(key)} />)}
              </ul>
              <Link href="/docs" className="group mt-8 inline-flex items-center justify-center gap-2 rounded-full border border-[#202124] px-5 py-3 text-sm font-semibold transition hover:bg-[#202124] hover:text-white">
                {t("pricingOpenDocs")}<ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
            </article>

            <article className="relative flex flex-col overflow-hidden rounded-[1.75rem] border border-[#f0ce58] bg-[linear-gradient(145deg,#fffdf4_0%,#fff6d8_100%)] p-6 shadow-[0_18px_60px_rgba(180,120,0,0.13)] md:p-8">
              <span className="absolute right-5 top-5 rounded-full bg-[#202124] px-3 py-1.5 text-xs font-semibold text-white">{t("pricingRecommended")}</span>
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#feefc3] text-[#b06000]"><Cloud size={23} /></div>
              <h2 className="mt-7 text-2xl font-semibold">{t("pricingManaged")}</h2>
              <p className="mt-2 min-h-12 text-sm leading-6 text-[#5f6368]">{t("pricingManagedDesc")}</p>
              <div className="mt-7 flex items-end gap-2 border-b border-[#e8cf77] pb-7">
                <span className="text-5xl font-semibold tracking-[-0.05em]">€2.99</span>
                <span className="pb-1 text-sm text-[#5f6368]">{t("pricingPerMonth")}</span>
              </div>
              <p className="mt-7 text-sm font-semibold">{t("pricingIncludes")}</p>
              <ul className="mt-4 flex-1 space-y-3">
                {managedFeatures.map((key) => <Feature key={key} text={t(key)} />)}
              </ul>
              <span className="mt-8 inline-flex items-center justify-center rounded-full bg-[#202124] px-5 py-3 text-sm font-semibold text-white opacity-80">{t("pricingComingSoon")}</span>
            </article>
          </div>

          <div className="mx-auto mt-10 max-w-5xl rounded-2xl border border-[#e3e6e8] bg-[#f8fafd] p-5 text-center">
            <p className="font-semibold">{t("pricingClarityTitle")}</p>
            <p className="mt-2 text-sm leading-6 text-[#5f6368]">{t("pricingClarityBody")}</p>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}

function Feature({ text }: { text: string }) {
  return <li className="flex items-start gap-3 text-sm text-[#3c4043]"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#e6f4ea] text-[#188038]"><Check size={13} /></span>{text}</li>;
}
