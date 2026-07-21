"use client";

import { ArrowLeft, Grid2X2, List, LogOut, Menu, Search, UserCircle, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { signOut } from "next-auth/react";
import type { Session } from "next-auth";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { clsx } from "clsx";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { Brand } from "@/components/ui/Brand";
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
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const view = searchParams.get("view") === "list" ? "list" : "grid";

  useEffect(() => {
    if (isMobileSearchOpen) {
      mobileSearchInputRef.current?.focus();
    }
  }, [isMobileSearchOpen]);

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
    <header className="sticky top-0 z-40 flex h-16 items-center gap-1 border-b border-[#e0e0e0] bg-white/95 px-2 backdrop-blur sm:gap-3 sm:px-4 md:px-6">
      <button
        type="button"
        aria-label={t("menuOpen")}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#5f6368] hover:bg-[#f1f3f4] sm:h-11 sm:w-11"
        onClick={onMenuClick}
      >
        <Menu size={22} />
      </button>
      <Brand
        name={t("appTitle")}
        hideNameOnMobile
        className="min-w-10 text-xl font-medium text-[#3c4043] sm:min-w-[132px]"
        markClassName="h-8 w-8 sm:h-9 sm:w-9"
      />
      <div className="relative mx-auto hidden max-w-3xl flex-1 items-center sm:flex">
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
      <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:ml-0 sm:gap-2 md:gap-3">
        <button
          type="button"
          aria-label={t("search")}
          className="flex h-10 w-10 items-center justify-center rounded-full text-[#5f6368] hover:bg-[#f1f3f4] sm:hidden"
          onClick={() => setIsMobileSearchOpen(true)}
        >
          <Search size={21} />
        </button>
        <select
          aria-label="Language"
          value={language}
          className="h-10 w-12 rounded-lg border border-[#dadce0] bg-white px-1 text-xs font-medium uppercase text-[#3c4043] outline-none transition focus:border-[#1a73e8] sm:hidden"
          onChange={(event) => setLanguage(event.target.value as LanguageCode)}
        >
          {LANGUAGES.map((item) => (
            <option key={item.code} value={item.code}>
              {item.code}
            </option>
          ))}
        </select>
        <select
          aria-label="Language"
          value={language}
          className="hidden h-10 rounded-lg border border-[#dadce0] bg-white px-2 text-sm text-[#3c4043] outline-none transition focus:border-[#1a73e8] sm:block md:mr-2"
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
              "absolute left-0 top-0 h-10 w-10 rounded-full bg-[#e8f0fe] transition-transform duration-200 ease-out sm:h-11 sm:w-11",
              view === "list" && "translate-x-full"
            )}
          />
          <button
            type="button"
            aria-label={t("gridView")}
            className={clsx(
              "relative z-10 flex h-10 w-10 items-center justify-center rounded-full text-[#5f6368] transition-colors duration-150 hover:bg-[#f1f3f4] sm:h-11 sm:w-11",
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
              "relative z-10 flex h-10 w-10 items-center justify-center rounded-full text-[#5f6368] transition-colors duration-150 hover:bg-[#f1f3f4] sm:h-11 sm:w-11",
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
          className="flex h-10 w-10 items-center justify-center rounded-full text-[#5f6368] hover:bg-[#f1f3f4] sm:h-11 sm:w-11"
          onClick={() => signOut({ callbackUrl: "/auth/login" })}
        >
          <LogOut size={20} />
        </button>
      </div>
      {isMobileSearchOpen ? (
        <div className="absolute inset-0 z-20 flex items-center gap-1 bg-white px-2 sm:hidden">
          <button
            type="button"
            aria-label={t("back")}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#5f6368] hover:bg-[#f1f3f4]"
            onClick={() => setIsMobileSearchOpen(false)}
          >
            <ArrowLeft size={22} />
          </button>
          <div className="relative flex min-w-0 flex-1 items-center">
            <input
              ref={mobileSearchInputRef}
              value={query}
              onChange={(event) => handleSearch(event.target.value)}
              placeholder={t("search")}
              className="h-11 w-full bg-transparent px-2 pr-11 text-base outline-none"
            />
            {query ? (
              <button
                type="button"
                aria-label={t("clearSearch")}
                className="absolute right-0 flex h-10 w-10 items-center justify-center rounded-full text-[#5f6368] hover:bg-[#f1f3f4]"
                onClick={() => handleSearch("")}
              >
                <X size={21} />
              </button>
            ) : null}
            {isPending ? (
              <span className="absolute right-3 text-xs text-[#5f6368]">{t("loading")}</span>
            ) : null}
          </div>
        </div>
      ) : null}
    </header>
  );
}
