"use client";

import { Check, LoaderCircle, LogOut, Monitor, Moon, RotateCcw, Settings, ShieldCheck, Sun } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { restoreDefaultLabels } from "@/app/actions/note-actions";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { LANGUAGES, type LanguageCode } from "@/lib/i18n";
import { useTheme, type ThemePreference } from "@/components/providers/ThemeProvider";

export function SettingsMenu({ onSignOut }: { onSignOut: () => void }) {
  const router = useRouter();
  const { language, setLanguage, t } = useLanguage();
  const { theme, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [restoreMessage, setRestoreMessage] = useState("");
  const [restoreError, setRestoreError] = useState(false);
  const [isRestoring, startRestoreTransition] = useTransition();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  function handleRestoreDefaultLabels() {
    setRestoreMessage("");
    setRestoreError(false);

    startRestoreTransition(async () => {
      const result = await restoreDefaultLabels();
      if (!result.ok) {
        setRestoreError(true);
        setRestoreMessage(t("restoreDefaultLabelsError"));
        return;
      }

      setRestoreMessage(
        result.restoredCount === 0
          ? t("restoreDefaultLabelsNone")
          : t("restoreDefaultLabelsSuccess").replace(
              "{count}",
              String(result.restoredCount)
            )
      );
      router.refresh();
    });
  }

  useEffect(() => {
    if (!isOpen) return;

    function closeOnOutsideClick(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus({ preventScroll: true });
      }
    }

    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  return (
    <div ref={menuRef} className="sm:relative">
      <button
        type="button"
        ref={triggerRef}
        aria-controls={isOpen ? "app-settings-panel" : undefined}
        aria-label={t("settings")}
        aria-expanded={isOpen}
        title={t("settings")}
        className="flex h-11 w-11 items-center justify-center rounded-full text-[#5f6368] transition hover:bg-[#f1f3f4] sm:h-11 sm:w-11"
        onClick={() => setIsOpen((value) => !value)}
      >
        <Settings size={21} />
      </button>

      {isOpen ? (
        <div
          id="app-settings-panel"
          role="region"
          aria-label={t("settings")}
          className="absolute right-0 top-[calc(100%+0.5rem)] z-50 max-h-[calc(100vh-5rem)] max-sm:left-2 max-sm:right-2 max-sm:max-h-[calc(100dvh-5rem-env(safe-area-inset-bottom))] sm:w-72 overscroll-contain overflow-y-auto rounded-2xl border border-[#dadce0] bg-white p-2 shadow-[0_8px_28px_rgba(60,64,67,0.24)] animate-page-in"
        >
          <Link
            href="/settings/account"
            onClick={() => setIsOpen(false)}
            className="mb-1 flex min-h-11 sm:min-h-0 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#3c4043] transition hover:bg-[#f1f3f4]"
          >
            <ShieldCheck size={17} className="shrink-0 text-[#1a73e8]" aria-hidden />
            <span>{t("accountSettingsMenuLink")}</span>
          </Link>
          <div className="my-1.5 border-t border-[#e0e0e0]" />
          <p className="px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-[#5f6368]">
            {t("appearance")}
          </p>
          <div className="grid grid-cols-3 gap-1" role="group" aria-label={t("appearance")}>
            {([
              ["light", t("themeLight"), Sun],
              ["dark", t("themeDark"), Moon],
              ["system", t("themeSystem"), Monitor]
            ] as const).map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                aria-pressed={theme === value}
                className={[
                  "flex flex-col items-center gap-1.5 rounded-xl px-2 py-2.5 text-xs text-[#3c4043] transition hover:bg-[#f1f3f4]",
                  theme === value ? "bg-[#e8f0fe] text-[#1a73e8]" : ""
                ].join(" ")}
                onClick={() => setTheme(value as ThemePreference)}
              >
                <Icon size={18} aria-hidden />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <div className="my-2 border-t border-[#e0e0e0]" />
          <p className="px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-[#5f6368]">
            {t("language")}
          </p>
          <div className="sm:max-h-72 sm:overflow-y-auto">
            {LANGUAGES.map((item) => (
              <button
                key={item.code}
                type="button"
                aria-pressed={language === item.code}
                className="flex min-h-11 sm:min-h-0 w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-[#3c4043] transition hover:bg-[#f1f3f4]"
                onClick={() => {
                  setLanguage(item.code as LanguageCode);
                  setIsOpen(false);
                  triggerRef.current?.focus({ preventScroll: true });
                }}
              >
                <span>{item.name}</span>
                {language === item.code ? <Check size={17} className="text-[#1a73e8]" /> : null}
              </button>
            ))}
          </div>
          <div className="mt-2 border-t border-[#e0e0e0] px-3 pb-2 pt-3">
            <p className="text-sm font-medium text-[#3c4043]">
              {t("restoreDefaultLabels")}
            </p>
            <p className="mt-1 text-xs leading-5 text-[#5f6368]">
              {t("restoreDefaultLabelsDescription")}
            </p>
            <button
              type="button"
              disabled={isRestoring}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-[#dadce0] px-3 py-2 text-sm font-medium text-[#1a73e8] transition hover:bg-[#f8fafd] disabled:cursor-wait disabled:opacity-60"
              onClick={handleRestoreDefaultLabels}
            >
              {isRestoring ? (
                <LoaderCircle size={16} className="animate-spin" aria-hidden />
              ) : (
                <RotateCcw size={16} aria-hidden />
              )}
              {isRestoring
                ? t("restoringDefaultLabels")
                : t("restoreDefaultLabelsButton")}
            </button>
            {restoreMessage ? (
              <p
                role="status"
                className={[
                  "mt-2 text-xs leading-5",
                  restoreError ? "text-[#d93025]" : "text-[#188038]"
                ].join(" ")}
              >
                {restoreMessage}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            className="mt-2 flex min-h-11 w-full items-center gap-2 rounded-xl border-t border-[#e0e0e0] px-3 py-2 text-left text-sm text-[#3c4043] hover:bg-[#f1f3f4] sm:hidden"
            onClick={onSignOut}
          >
            <LogOut size={18} aria-hidden />
            {t("signOut")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
