"use client";

import { BookOpen, CheckCircle2, Database, Download, ExternalLink, KeyRound, RefreshCw, Server, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { PublicFooter, PublicHeader } from "@/components/public/PublicHeader";
import { useLanguage } from "@/components/providers/LanguageProvider";

const installCommand = `git clone <your-clipora-repository-url> clipora
cd clipora
cp .env.example .env
docker compose up -d --build`;

const updateCommand = `git pull
docker compose up -d --build
docker image prune -f`;

const backupCommand = `docker run --rm \\
  -v clipora_clipora-data:/data \\
  -v "$(pwd)":/backup \\
  alpine tar czf /backup/clipora-backup.tar.gz -C /data .`;

export function SelfHostedDocsPage() {
  const { t } = useLanguage();
  const sections = [
    ["overview", t("docsOverview")],
    ["features", t("docsFeatures")],
    ["requirements", t("docsRequirements")],
    ["installation", t("docsInstallation")],
    ["environment", t("docsEnvironment")],
    ["oauth", t("docsGoogleOAuth")],
    ["storage", t("docsStorage")],
    ["updates", t("docsUpdates")],
    ["backup", t("docsBackup")],
    ["security", t("docsSecurity")]
  ];

  return (
    <div className="min-h-screen bg-white text-[#202124]">
      <PublicHeader />
      <main>
        <section className="border-b border-[#e8eaed] bg-[linear-gradient(180deg,#fff9e7_0%,#fff_100%)] px-4 py-14 md:px-8 md:py-20">
          <div className="mx-auto max-w-7xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#ead88d] bg-white px-3.5 py-2 text-sm font-medium text-[#5f6368] shadow-sm">
              <BookOpen size={15} className="text-[#b06000]" />{t("docsEyebrow")}
            </span>
            <h1 className="mt-6 max-w-4xl text-4xl font-semibold tracking-[-0.045em] md:text-6xl">{t("docsTitle")}</h1>
            <p className="mt-5 max-w-3xl text-base leading-7 text-[#5f6368] md:text-lg">{t("docsSubtitle")}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#installation" className="inline-flex items-center gap-2 rounded-full bg-[#202124] px-5 py-3 text-sm font-semibold text-white hover:bg-[#3c4043]">
                <Download size={16} />{t("docsStart")}
              </a>
              <Link href="/pricing" className="inline-flex items-center gap-2 rounded-full border border-[#dadce0] bg-white px-5 py-3 text-sm font-semibold hover:bg-[#f8fafd]">
                {t("navPricing")}<ExternalLink size={15} />
              </Link>
            </div>
          </div>
        </section>

        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-12 md:px-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:py-16">
          <aside className="hidden lg:block">
            <nav className="sticky top-24 space-y-1 border-l border-[#dadce0] pl-4">
              {sections.map(([id, label]) => (
                <a key={id} href={`#${id}`} className="block rounded-r-lg px-3 py-2 text-sm text-[#5f6368] hover:bg-[#f1f3f4] hover:text-[#202124]">{label}</a>
              ))}
            </nav>
          </aside>

          <article className="min-w-0 max-w-4xl space-y-14">
            <DocSection id="overview" icon={CheckCircle2} title={t("docsOverview")}>
              <p>{t("docsOverviewBody")}</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {[t("landingFeatureOneBody"), t("landingFeatureTwoBody"), t("landingFeatureThreeBody"), t("landingFeatureFourBody"), t("docsImageFeature")].map((item) => (
                  <div key={item} className="flex items-start gap-3 rounded-xl border border-[#e3e6e8] bg-[#f8fafd] p-4 text-sm"><CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#188038]" />{item}</div>
                ))}
              </div>
            </DocSection>

            <DocSection id="features" icon={Sparkles} title={t("docsFeatures")}>
              <p>{t("docsFeaturesBody")}</p>
              <div className="mt-5 grid gap-3">
                {[t("docsLabelCountsFeature"), t("docsHomepageVisibilityFeature"), t("docsJournalFeature")].map((item) => (
                  <div key={item} className="flex items-start gap-3 rounded-xl border border-[#e3e6e8] bg-[#f8fafd] p-4 text-sm">
                    <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#188038]" />
                    {item}
                  </div>
                ))}
              </div>
            </DocSection>

            <DocSection id="requirements" icon={Server} title={t("docsRequirements")}>
              <p>{t("docsRequirementsBody")}</p>
              <ul className="mt-5 list-disc space-y-2 pl-5 text-sm text-[#3c4043]">
                <li>Docker Engine 24+</li><li>Docker Compose v2</li><li>1 CPU / 512 MB RAM</li><li>{t("docsDomainOptional")}</li>
              </ul>
            </DocSection>

            <DocSection id="installation" icon={Download} title={t("docsInstallation")}>
              <p>{t("docsInstallationBody")}</p>
              <CodeBlock code={installCommand} />
              <p className="mt-4">{t("docsOpenApp")} <code className="rounded bg-[#f1f3f4] px-1.5 py-1 text-sm">http://localhost:3000</code></p>
            </DocSection>

            <DocSection id="environment" icon={KeyRound} title={t("docsEnvironment")}>
              <p>{t("docsEnvironmentBody")}</p>
              <div className="mt-5 overflow-x-auto rounded-xl border border-[#dadce0]">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead className="bg-[#f8fafd] text-[#5f6368]"><tr><th className="px-4 py-3">Variable</th><th className="px-4 py-3">Required</th><th className="px-4 py-3">Description</th></tr></thead>
                  <tbody className="divide-y divide-[#e8eaed]">
                    <EnvRow name="DATABASE_URL" required="Yes" description="PostgreSQL connection URL reachable from the application container" />
                    <EnvRow name="NEXTAUTH_URL" required="Yes" description="Public application URL, including https:// in production" />
                    <EnvRow name="NEXTAUTH_SECRET" required="Yes" description="Long random secret used to sign authentication data" />
                    <EnvRow name="GOOGLE_CLIENT_ID" required="No" description="Optional Google OAuth client ID" />
                    <EnvRow name="GOOGLE_CLIENT_SECRET" required="No" description="Optional Google OAuth client secret" />
                    <EnvRow name="STORAGE_DRIVER" required="No" description="Use local (default) or s3 upload storage" />
                    <EnvRow name="S3_ENDPOINT" required="With s3" description="S3-compatible API endpoint, including https://" />
                    <EnvRow name="S3_REGION" required="No" description="S3 signing region; defaults to us-east-1" />
                    <EnvRow name="S3_BUCKET" required="No" description="Private upload bucket; defaults to clipora" />
                    <EnvRow name="S3_ACCESS_KEY_ID" required="With s3" description="S3 access key ID" />
                    <EnvRow name="S3_SECRET_ACCESS_KEY" required="With s3" description="S3 secret access key" />
                    <EnvRow name="S3_FORCE_PATH_STYLE" required="No" description="Path-style S3 URLs; defaults to true for self-hosted services" />
                    <EnvRow name="HOST_PORT" required="No" description="Host port exposed by Docker Compose; defaults to 3000" />
                  </tbody>
                </table>
              </div>
            </DocSection>

            <DocSection id="oauth" icon={KeyRound} title={t("docsGoogleOAuth")}>
              <p>{t("docsGoogleOAuthBody")}</p>
              <CodeBlock code={`https://your-domain.example/api/auth/callback/google`} />
            </DocSection>

            <DocSection id="storage" icon={Database} title={t("docsStorage")}>
              <p>{t("docsStorageBody")}</p>
              <CodeBlock code={`volumes:\n  - clipora-data:/app/data`} />
            </DocSection>

            <DocSection id="updates" icon={RefreshCw} title={t("docsUpdates")}>
              <p>{t("docsUpdatesBody")}</p><CodeBlock code={updateCommand} />
            </DocSection>

            <DocSection id="backup" icon={Database} title={t("docsBackup")}>
              <p>{t("docsBackupBody")}</p><CodeBlock code={backupCommand} />
            </DocSection>

            <DocSection id="security" icon={ShieldCheck} title={t("docsSecurity")}>
              <p>{t("docsSecurityBody")}</p>
              <ul className="mt-5 space-y-3">
                {[t("docsSecurityHttps"), t("docsSecuritySecret"), t("docsSecurityBackup"), t("docsSecurityProxy")].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm"><ShieldCheck size={17} className="mt-0.5 shrink-0 text-[#188038]" />{item}</li>
                ))}
              </ul>
            </DocSection>
          </article>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

function DocSection({ id, icon: Icon, title, children }: { id: string; icon: typeof Server; title: string; children: React.ReactNode }) {
  return <section id={id} className="scroll-mt-24"><div className="mb-4 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#feefc3] text-[#b06000]"><Icon size={19} /></span><h2 className="text-2xl font-semibold tracking-[-0.025em]">{title}</h2></div><div className="text-sm leading-7 text-[#5f6368] md:text-base">{children}</div></section>;
}

function CodeBlock({ code }: { code: string }) {
  return <pre className="mt-5 overflow-x-auto rounded-xl bg-[#202124] p-4 text-sm leading-6 text-[#f8fafd]"><code>{code}</code></pre>;
}

function EnvRow({ name, required, description }: { name: string; required: string; description: string }) {
  return <tr><td className="px-4 py-3 font-mono text-xs text-[#202124]">{name}</td><td className="px-4 py-3 text-[#5f6368]">{required}</td><td className="px-4 py-3 text-[#5f6368]">{description}</td></tr>;
}
