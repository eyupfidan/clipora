"use client";

import { Check, Settings } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { LANGUAGES, type LanguageCode } from "@/lib/i18n";

export function SettingsMenu() {
  const { language, setLanguage, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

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
          className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-56 overflow-hidden rounded-2xl border border-[#dadce0] bg-white p-2 shadow-[0_8px_28px_rgba(60,64,67,0.24)] animate-page-in"
        >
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
        </div>
      ) : null}
    </div>
  );
}
