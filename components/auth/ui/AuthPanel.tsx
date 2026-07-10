import Link from "next/link";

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
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <section className="w-full max-w-md rounded-lg border border-[#dadce0] bg-white p-6 shadow-sm">
        <div className="mb-6">
          <Link href="/" className="mb-5 flex items-center gap-2 text-xl font-semibold text-[#3c4043]">
            <span className="grid h-9 w-9 place-items-center rounded bg-[#fbbc04] font-bold text-white">
              C
            </span>
            Clipora
          </Link>
          <h1 className="text-2xl font-semibold text-[#202124]">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-[#5f6368]">{description}</p>
        </div>
        {children}
        {footerText && footerHref && footerLinkText ? (
          <p className="mt-6 text-center text-sm text-[#5f6368]">
            {footerText}{" "}
            <Link href={footerHref} className="font-semibold text-[#0b57d0]">
              {footerLinkText}
            </Link>
          </p>
        ) : null}
      </section>
    </main>
  );
}
