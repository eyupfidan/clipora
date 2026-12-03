"use client";

import { clsx } from "clsx";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { MOODS } from "@/lib/journal/mood";

export function MoodPicker({ value, onChange }: { value: number | null; onChange: (mood: number | null) => void }) {
  const { t } = useLanguage();

  return (
    <div role="radiogroup" aria-label={t("journalMood")} className="flex items-center gap-1.5">
      <span className="mr-1 text-xs font-medium text-[#5f6368]">{t("journalMood")}</span>
      {MOODS.map((mood) => {
        const isActive = value === mood.value;
        return (
          <button
            key={mood.value}
            type="button"
            role="radio"
            aria-checked={isActive}
            aria-label={t(mood.labelKey)}
            title={t(mood.labelKey)}
            className={clsx(
              "grid h-9 w-9 place-items-center rounded-full text-xl transition",
              isActive ? "bg-[#feefc3] ring-2 ring-[#f9ab00]" : "opacity-60 grayscale hover:bg-black/5 hover:opacity-100 hover:grayscale-0"
            )}
            onClick={() => onChange(isActive ? null : mood.value)}
          >
            <span aria-hidden>{mood.emoji}</span>
          </button>
        );
      })}
    </div>
  );
}
