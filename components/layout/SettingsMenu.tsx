"use client";

import { Check, LoaderCircle, Monitor, Moon, RotateCcw, Settings, Sliders, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { restoreDefaultLabels } from "@/app/actions/note-actions";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { LANGUAGES, type LanguageCode } from "@/lib/i18n";
import { useTheme, type ThemePreference } from "@/components/providers/ThemeProvider";
import { JobSettingsModal } from "@/components/jobs/JobSettingsModal";

export function SettingsMenu() {
  const router = useRouter();
  const { language, setLanguage, t } = useLanguage();
  const { theme, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [isJobSettingsOpen, setIsJobSettingsOpen] = useState(false);
  const [restoreMessage, setRestoreMessage] = useState("");
  const [restoreError, setRestoreError] = useState(false);
  const [isRestoring, startRestoreTransition] = useTransition();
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
      if (event.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        aria-label={t("settings")}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        title={t("settings")}
        className="flex h-10 w-10 items-center justify-center rounded-full text-[#5f6368] transition hover:bg-[#f1f3f4] sm:h-11 sm:w-11"
        onClick={() => setIsOpen((value) => !value)}
      >
        <Settings size={21} />
      </button>

      {isOpen ? (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+0.5rem)] z-50 max-h-[calc(100vh-5rem)] w-72 overflow-y-auto rounded-2xl border border-[#dadce0] bg-white p-2 shadow-[0_8px_28px_rgba(60,64,67,0.24)] animate-page-in"
        >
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
                role="menuitemradio"
                aria-checked={theme === value}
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
          <div className="max-h-72 overflow-y-auto">
            {LANGUAGES.map((item) => (
              <button
                key={item.code}
                type="button"
                role="menuitemradio"
                aria-checked={language === item.code}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-[#3c4043] transition hover:bg-[#f1f3f4]"
                onClick={() => {
                  setLanguage(item.code as LanguageCode);
                  setIsOpen(false);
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
              role="menuitem"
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
          <div className="mt-2 border-t border-[#e0e0e0] px-3 pb-2 pt-3">
            <p className="text-sm font-medium text-[#3c4043]">
              {t("jobSettingsTitle")}
            </p>
            <p className="mt-1 text-xs leading-5 text-[#5f6368]">
              {t("jobSettingsMenuDesc")}
            </p>
            <button
              type="button"
              role="menuitem"
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-[#dadce0] px-3 py-2 text-sm font-medium text-[#1a73e8] transition hover:bg-[#f8fafd]"
              onClick={() => {
                setIsOpen(false);
                setIsJobSettingsOpen(true);
              }}
            >
              <Sliders size={16} aria-hidden />
              <span>{t("jobSettingsConfigure")}</span>
            </button>
          </div>
        </div>
      ) : null}

      <JobSettingsModal
        isOpen={isJobSettingsOpen}
        onClose={() => setIsJobSettingsOpen(false)}
      />
    </div>
  );
}
