"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "@/components/providers/LanguageProvider";

type JournalDatePickerProps = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

function monthKeyFromDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.slice(0, 7) : new Date().toISOString().slice(0, 7);
}

function moveMonth(monthKey: string, amount: number) {
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + amount, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function getLocalDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export function JournalDatePicker({ value, onChange, disabled }: JournalDatePickerProps) {
  const { language, t } = useLanguage();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => monthKeyFromDate(value));
  const today = getLocalDate();

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) setIsOpen(false);
    }
    window.addEventListener("pointerdown", handlePointerDown);
    return () => window.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  const calendar = useMemo(() => {
    const [year, month] = visibleMonth.split("-").map(Number);
    const firstDay = new Date(Date.UTC(year, month - 1, 1));
    const leadingDays = (firstDay.getUTCDay() + 6) % 7;
    const dayCount = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return { year, month, leadingDays, dayCount };
  }, [visibleMonth]);

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, index) =>
      new Intl.DateTimeFormat(language, { weekday: "narrow", timeZone: "UTC" })
        .format(new Date(Date.UTC(2024, 0, 1 + index)))
    ),
    [language]
  );

  const formattedDate = value
    ? new Intl.DateTimeFormat(language, {
        day: "numeric",
        month: "long",
        year: "numeric",
        weekday: "long",
        timeZone: "UTC"
      }).format(new Date(`${value}T00:00:00Z`))
    : t("journalDate");
  const monthTitle = new Intl.DateTimeFormat(language, {
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${visibleMonth}-01T00:00:00Z`));

  function selectDate(day: number) {
    const nextValue = `${calendar.year}-${String(calendar.month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    onChange(nextValue);
    setIsOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  }

  return (
    <div
      ref={wrapperRef}
      className="relative"
      onKeyDown={(event) => {
        if (isOpen && event.key === "Escape") {
          event.preventDefault();
          setIsOpen(false);
          triggerRef.current?.focus({ preventScroll: true });
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={isOpen}
        className="flex w-full items-center gap-3 rounded-xl border border-black/10 bg-white/65 px-4 py-3 text-left shadow-sm transition hover:bg-white/85 focus:outline-none focus:ring-2 focus:ring-[#fbbc04] disabled:opacity-60"
        onClick={() => {
          setVisibleMonth(monthKeyFromDate(value));
          setIsOpen((open) => !open);
        }}
        disabled={disabled}
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#fbbc04]/20 text-[#b06000]">
          <CalendarDays size={21} />
        </span>
        <span>
          <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5f6368]">
            {t("journalDate")}
          </span>
          <span className="mt-0.5 block text-sm font-medium capitalize text-[#202124]">{formattedDate}</span>
        </span>
      </button>

      {isOpen ? (
        <div className="relative z-50 mt-2 w-full max-sm:p-2 sm:absolute sm:left-0 sm:top-[calc(100%+0.5rem)] sm:mt-0 sm:w-[min(21rem,calc(100vw-3rem))] animate-note-editor-in rounded-2xl border border-[#dadce0] bg-white p-4 shadow-[0_12px_36px_rgba(60,64,67,0.24)]">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label={t("previousMonth")}
              className="grid h-9 w-9 place-items-center rounded-full text-[#5f6368] hover:bg-[#f1f3f4]"
              onClick={() => setVisibleMonth((month) => moveMonth(month, -1))}
            >
              <ChevronLeft size={19} />
            </button>
            <p className="text-sm font-semibold capitalize text-[#3c4043]">{monthTitle}</p>
            <button
              type="button"
              aria-label={t("nextMonth")}
              className="grid h-9 w-9 place-items-center rounded-full text-[#5f6368] hover:bg-[#f1f3f4]"
              onClick={() => setVisibleMonth((month) => moveMonth(month, 1))}
            >
              <ChevronRight size={19} />
            </button>
          </div>
          <div className="mt-3 grid grid-cols-7 gap-1 text-center">
            {weekDays.map((day, index) => (
              <span key={`${day}-${index}`} className="py-1 text-[11px] font-semibold uppercase text-[#80868b]">
                {day}
              </span>
            ))}
            {Array.from({ length: calendar.leadingDays }, (_, index) => <span key={`empty-${index}`} />)}
            {Array.from({ length: calendar.dayCount }, (_, index) => {
              const day = index + 1;
              const dateValue = `${calendar.year}-${String(calendar.month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
              const selected = dateValue === value;
              const isToday = dateValue === today;
              return (
                <button
                  key={dateValue}
                  aria-pressed={selected}
                  aria-current={isToday ? "date" : undefined}
                  type="button"
                  className={[
                    "grid aspect-square place-items-center rounded-full text-sm transition",
                    selected
                      ? "bg-[#fbbc04] font-semibold text-[#202124]"
                      : "text-[#3c4043] hover:bg-[#feefc3]",
                    isToday && !selected ? "ring-1 ring-[#f9ab00]" : ""
                  ].join(" ")}
                  onClick={() => selectDate(day)}
                >
                  {day}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="mt-3 w-full rounded-lg py-2 text-sm font-medium text-[#1a73e8] hover:bg-[#e8f0fe]"
            onClick={() => {
              onChange(today);
              setVisibleMonth(today.slice(0, 7));
              setIsOpen(false);
              triggerRef.current?.focus({ preventScroll: true });
            }}
          >
            {t("today")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
