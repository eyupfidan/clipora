"use client";

import { ArrowLeft, Grid2X2, List, LogOut, Menu, Search, UserCircle, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { signOut } from "next-auth/react";
import type { Session } from "next-auth";
import { useEffect, useRef, useState, useTransition } from "react";
import { clsx } from "clsx";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { SettingsMenu } from "@/components/layout/SettingsMenu";
import { Brand } from "@/components/ui/Brand";

type HeaderProps = {
  onMenuClick: () => void;
  user: Session["user"] | null;
};

export function Header({ onMenuClick, user }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { t } = useLanguage();
  const urlQuery = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const desktopSearchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isTypingRef = useRef(false);

  const view = searchParams.get("view") === "list" ? "list" : "grid";
  const isJournalPage = pathname.startsWith("/journal");

  useEffect(() => {
    if (isMobileSearchOpen) {
      mobileSearchInputRef.current?.focus();
    }
  }, [isMobileSearchOpen]);

  // Keep local query state in sync when URL changes externally (e.g. navigation, back/forward),
  // but NEVER overwrite the input while the user is actively typing!
  useEffect(() => {
    if (!isTypingRef.current) {
      setQuery(urlQuery);
    }
  }, [urlQuery]);

  // Cleanup pending debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  function applySearch(newQuery: string) {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    const trimmed = newQuery.trim();
    const params = new URLSearchParams(searchParams.toString());

    if (trimmed) {
      params.set("q", trimmed);
    } else {
      params.delete("q");
    }
    // Always reset to page 1 on new search
    params.delete("page");

    const searchStr = params.toString();
    const newUrl = `${pathname}${searchStr ? `?${searchStr}` : ""}`;

    startTransition(() => {
      router.replace(newUrl, { scroll: false });
      isTypingRef.current = false;
    });
  }

  function handleSearchChange(value: string) {
    isTypingRef.current = true;
    setQuery(value);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      applySearch(value);
    }, 280);
  }

  function handleClearSearch() {
    isTypingRef.current = false;
    setQuery("");
    applySearch("");
    desktopSearchInputRef.current?.focus();
    mobileSearchInputRef.current?.focus();
  }

  function updateParam(name: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(name, value);
    } else {
      params.delete(name);
    }

    startTransition(() => {
      router.replace(`${pathname}${params.toString() ? `?${params.toString()}` : ""}`, { scroll: false });
    });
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
      <div className={clsx(
        "relative mx-auto max-w-3xl flex-1 items-center",
        isJournalPage ? "hidden" : "hidden sm:flex"
      )}>
        <Search className="pointer-events-none absolute left-4 text-[#5f6368]" size={20} />
        <input
          ref={desktopSearchInputRef}
          value={query}
          onChange={(event) => handleSearchChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              applySearch(query);
            }
          }}
          placeholder={t("search")}
          className="h-12 w-full rounded-lg border border-transparent bg-[#f1f3f4] pl-12 pr-10 outline-none transition focus:border-[#dadce0] focus:bg-white focus:shadow-keep"
        />
        {query ? (
          <button
            type="button"
            aria-label={t("clearSearch")}
            className="absolute right-3 flex h-8 w-8 items-center justify-center rounded-full text-[#5f6368] transition hover:bg-[#e8eaed]"
            onClick={handleClearSearch}
          >
            <X size={18} />
          </button>
        ) : isPending ? (
          <span className="absolute right-3 text-xs text-[#5f6368]">{t("loading")}</span>
        ) : null}
      </div>
      {isJournalPage ? <div className="flex-1" /> : null}
      <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:ml-0 sm:gap-2 md:gap-3">
        {!isJournalPage ? (
          <button
            type="button"
            aria-label={t("search")}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#5f6368] hover:bg-[#f1f3f4] sm:hidden"
            onClick={() => setIsMobileSearchOpen(true)}
          >
            <Search size={21} />
          </button>
        ) : null}
        <SettingsMenu />
        {!isJournalPage ? <div className="relative flex items-center rounded-full">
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
        </div> : null}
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
      {isMobileSearchOpen && !isJournalPage ? (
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
              onChange={(event) => handleSearchChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  applySearch(query);
                }
              }}
              placeholder={t("search")}
              className="h-11 w-full bg-transparent px-2 pr-11 text-base outline-none"
            />
            {query ? (
              <button
                type="button"
                aria-label={t("clearSearch")}
                className="absolute right-0 flex h-10 w-10 items-center justify-center rounded-full text-[#5f6368] hover:bg-[#f1f3f4]"
                onClick={handleClearSearch}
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
