"use client";

import { Grid2X2, List, LogOut, Menu, Search, UserCircle } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { signOut } from "next-auth/react";
import type { Session } from "next-auth";
import { useMemo, useState, useTransition } from "react";
import { clsx } from "clsx";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { LANGUAGES, type LanguageCode } from "@/lib/i18n";

type HeaderProps = {
  onMenuClick: () => void;
  user: Session["user"] | null;
};

export function Header({ onMenuClick, user }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { language, setLanguage, t } = useLanguage();
  const urlQuery = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  const [isPending, startTransition] = useTransition();
  const view = searchParams.get("view") === "list" ? "list" : "grid";

  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  const baseParams = useMemo(() => new URLSearchParams(searchParams.toString()), [searchParams]);

  function updateParam(name: string, value: string | null) {
    const params = new URLSearchParams(baseParams.toString());
    if (value) {
      params.set(name, value);
    } else {
      params.delete(name);
    }

    startTransition(() => {
      router.push(`${pathname}${params.toString() ? `?${params.toString()}` : ""}`);
    });
  }

  function handleSearch(value: string) {
    setQuery(value);
    updateParam("q", value.trim() || null);
  }

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-2 border-b border-[#e0e0e0] bg-white/95 px-2 backdrop-blur md:gap-3 md:px-6">
      <button
        type="button"
        aria-label={t("menuOpen")}
        className="rounded-full p-3 text-[#5f6368] hover:bg-[#f1f3f4]"
        onClick={onMenuClick}
      >
        <Menu size={22} />
      </button>
      <div className="flex min-w-[48px] items-center gap-2 text-xl text-[#5f6368] sm:min-w-[132px]">
        <div className="grid h-9 w-9 place-items-center rounded bg-[#fbbc04] font-bold text-white">
          C
        </div>
        <span className="hidden sm:inline">{t("appTitle")}</span>
      </div>
      <div className="relative mx-auto flex max-w-3xl flex-1 items-center">
        <Search className="pointer-events-none absolute left-4 text-[#5f6368]" size={20} />
        <input
          value={query}
          onChange={(event) => handleSearch(event.target.value)}
          placeholder={t("search")}
          className="h-12 w-full rounded-lg border border-transparent bg-[#f1f3f4] pl-12 pr-4 outline-none transition focus:border-[#dadce0] focus:bg-white focus:shadow-keep"
        />
        {isPending ? (
          <span className="absolute right-3 text-xs text-[#5f6368]">{t("loading")}</span>
        ) : null}
      </div>
      <div className="flex items-center gap-2 md:gap-3">
        <select
          aria-label="Language"
          value={language}
          className="mr-1 h-10 w-16 rounded-lg border border-[#dadce0] bg-white px-2 text-sm text-[#3c4043] outline-none transition focus:border-[#1a73e8] sm:w-auto md:mr-2"
          onChange={(event) => setLanguage(event.target.value as LanguageCode)}
        >
          {LANGUAGES.map((item) => (
            <option key={item.code} value={item.code}>
              {item.name}
            </option>
          ))}
        </select>
        <div className="relative flex items-center rounded-full">
          <span
            aria-hidden="true"
            className={clsx(
              "absolute left-0 top-0 h-11 w-11 rounded-full bg-[#e8f0fe] transition-transform duration-200 ease-out",
              view === "list" && "translate-x-[52px]"
            )}
          />
          <button
            type="button"
            aria-label={t("gridView")}
            className={clsx(
              "relative z-10 rounded-full p-3 text-[#5f6368] transition-colors duration-150 hover:bg-[#f1f3f4]",
              view === "grid" && "text-[#1a73e8]"
            )}
            onClick={() => updateParam("view", "grid")}
          >
            <Grid2X2 size={20} />
          </button>
          <button
            type="button"
            aria-label={t("listView")}
            className={clsx(
              "relative z-10 ml-2 rounded-full p-3 text-[#5f6368] transition-colors duration-150 hover:bg-[#f1f3f4]",
              view === "list" && "text-[#1a73e8]"
            )}
            onClick={() => updateParam("view", "list")}
          >
            <List size={20} />
          </button>
        </div>
        <div className="hidden min-w-0 items-center gap-2 border-l border-[#e0e0e0] pl-3 text-sm text-[#3c4043] lg:flex">
          <UserCircle size={20} className="shrink-0 text-[#5f6368]" />
          <span className="max-w-36 truncate">{user?.name || user?.email}</span>
        </div>
        <button
          type="button"
          aria-label={t("signOut")}
          title={t("signOut")}
          className="rounded-full p-3 text-[#5f6368] hover:bg-[#f1f3f4]"
          onClick={() => signOut({ callbackUrl: "/auth/login" })}
        >
          <LogOut size={20} />
        </button>
      </div>
    </header>
  );
}
