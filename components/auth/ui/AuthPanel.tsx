import { CheckCircle2, LockKeyhole, Sparkles, Tag } from "lucide-react";
import Link from "next/link";
import { Brand } from "@/components/ui/Brand";

type AuthPanelProps = {
  title: string;
  description: string;
  children: React.ReactNode;
  footerText?: string;
  footerHref?: string;
  footerLinkText?: string;
};

export function AuthPanel({
  title,
  description,
  children,
  footerText,
  footerHref,
  footerLinkText
}: AuthPanelProps) {
  return (
    <main className="keep-mobile-form relative isolate flex min-h-screen max-sm:min-h-[100dvh] items-center justify-center overflow-hidden bg-[#f8fafd] px-4 py-6 text-[#202124] sm:py-10 lg:px-8">
      <div className="absolute inset-0 -z-20 bg-[radial-gradient(circle_at_10%_18%,#fff3c4_0,transparent_30%),radial-gradient(circle_at_90%_82%,#e8f0fe_0,transparent_28%),linear-gradient(180deg,#fff_0%,#f8fafd_100%)]" />
      <div className="absolute -left-24 bottom-10 -z-10 h-72 w-72 rounded-full border-[42px] border-white/50" />
      <div className="absolute -right-20 top-10 -z-10 h-64 w-64 rounded-full bg-white/30 blur-3xl" />

      <section className="grid w-full max-w-5xl overflow-hidden rounded-[1.75rem] border border-[#dfe3e7] bg-white shadow-[0_32px_90px_rgba(60,64,67,0.16),0_4px_12px_rgba(60,64,67,0.06)] lg:min-h-[680px] lg:grid-cols-[0.9fr_1.1fr]">
        <aside className="relative hidden overflow-hidden border-r border-[#efd87d] bg-[linear-gradient(145deg,#fff9e5_0%,#feefc3_55%,#fce28a_100%)] p-9 lg:flex lg:flex-col">
          <div className="absolute -right-24 -top-20 h-64 w-64 rounded-full border-[42px] border-white/30" />
          <div className="absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-white/30 blur-2xl" />

          <Link href="/" className="relative z-10 w-fit text-xl font-semibold text-[#3c4043]">
            <Brand markClassName="h-10 w-10" />
          </Link>

          <div className="relative z-10 my-auto py-10" aria-hidden="true">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/70 px-3 py-2 text-sm font-medium text-[#5f6368] shadow-sm backdrop-blur">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-[#fbbc04] text-[#714d00]">
                <Sparkles size={14} />
              </span>
              Clipora
            </div>

            <div className="relative mx-auto h-[300px] max-w-[360px]">
              <div className="absolute left-0 top-7 w-[62%] -rotate-3 rounded-2xl border border-black/10 bg-white p-5 shadow-[0_16px_36px_rgba(60,64,67,0.14)]">
                <div className="mb-4 flex items-center justify-between">
                  <span className="h-3 w-24 rounded-full bg-[#202124]/75" />
                  <CheckCircle2 size={18} className="text-[#188038]" />
                </div>
                <div className="space-y-3">
                  <span className="block h-2 w-full rounded-full bg-[#202124]/10" />
                  <span className="block h-2 w-4/5 rounded-full bg-[#202124]/10" />
                  <span className="block h-2 w-2/3 rounded-full bg-[#202124]/10" />
                </div>
                <div className="mt-5 flex gap-2">
                  <span className="h-6 w-14 rounded-full bg-[#e6f4ea]" />
                  <span className="h-6 w-12 rounded-full bg-[#e8f0fe]" />
                </div>
              </div>

              <div className="absolute bottom-5 right-0 w-[58%] rotate-3 rounded-2xl border border-black/10 bg-[#fce8e6] p-5 shadow-[0_18px_42px_rgba(60,64,67,0.16)]">
                <div className="mb-5 flex items-center gap-2 text-[#c5221f]">
                  <Tag size={18} />
                  <span className="h-3 w-20 rounded-full bg-[#202124]/70" />
                </div>
                <div className="space-y-3">
                  <span className="block h-2 w-full rounded-full bg-[#202124]/10" />
                  <span className="block h-2 w-3/4 rounded-full bg-[#202124]/10" />
                </div>
              </div>

              <div className="absolute right-7 top-0 grid h-11 w-11 place-items-center rounded-2xl bg-white text-[#1a73e8] shadow-lg">
                <LockKeyhole size={20} />
              </div>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2 text-sm font-medium text-[#5f6368]">
            <LockKeyhole size={16} />
            <span className="h-2 w-40 rounded-full bg-[#5f6368]/20" />
          </div>
        </aside>

        <div className="flex min-w-0 flex-col p-5 sm:p-8 lg:p-12">
          <Link href="/" className="mb-8 max-sm:mb-5 w-fit text-xl font-semibold text-[#3c4043] lg:hidden">
            <Brand markClassName="h-10 w-10" />
          </Link>

          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-2">
            <div className="mb-7 max-sm:mb-5">
              <span className="mb-5 grid h-11 w-11 place-items-center rounded-2xl bg-[#feefc3] text-[#b06000]">
                <Sparkles size={20} />
              </span>
              <h1 className="text-3xl font-semibold tracking-[-0.035em] text-[#202124] sm:text-4xl">{title}</h1>
              <p className="mt-3 text-sm leading-6 text-[#5f6368] sm:text-base sm:leading-7">{description}</p>
            </div>

            {children}

            {footerText && footerHref && footerLinkText ? (
              <p className="mt-7 text-center text-sm text-[#5f6368]">
                {footerText}{" "}
                <Link href={footerHref} className="rounded font-semibold text-[#202124] underline decoration-[#fbbc04] decoration-2 underline-offset-4 transition hover:decoration-[#f9ab00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f9ab00]">
                  {footerLinkText}
                </Link>
              </p>
            ) : null}
          </div>
        </div>
      </section>
    </main>
  );
}
