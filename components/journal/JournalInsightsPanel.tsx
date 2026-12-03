"use client";

import { CalendarHeart, Flame, NotebookPen, Trophy } from "lucide-react";
import Link from "next/link";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { addDays } from "@/lib/journal/insights";
import { getMoodEmoji } from "@/lib/journal/mood";
import type { JournalInsights } from "@/lib/journal/queries";
import { hasChecklistContent, parseChecklistItems } from "@/lib/notes/note-content";

const moodColors: Record<number, string> = {
  1: "#fde7a6",
  2: "#fdd77a",
  3: "#fbc94a",
  4: "#f9ab00",
  5: "#e37400"
};
const noMoodColor = "#fbbc04";
const emptyColor = "#ebedf0";
const weeks = 53;

function excerpt(title: string, content: string) {
  if (title) return title;
  if (hasChecklistContent(content)) {
    return parseChecklistItems(content).map((item) => item.text).filter(Boolean).join(" · ");
  }
  return content;
}

export function JournalInsightsPanel({ insights }: { insights: JournalInsights }) {
  const { t, language } = useLanguage();
  const activity = new Map(insights.activity.map((day) => [day.date, day.mood]));
  const todayWeekday = (new Date(`${insights.today}T00:00:00Z`).getUTCDay() + 6) % 7;
  const gridStart = addDays(insights.today, -(weeks - 1) * 7 - todayWeekday);
  const columns = Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => addDays(gridStart, week * 7 + day))
  );
  const dayFormatter = new Intl.DateTimeFormat(language, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const monthFormatter = new Intl.DateTimeFormat(language, { month: "short", timeZone: "UTC" });

  const stats = [
    { key: "current", icon: Flame, label: t("journalCurrentStreak"), value: insights.currentStreak },
    { key: "longest", icon: Trophy, label: t("journalLongestStreak"), value: insights.longestStreak },
    { key: "total", icon: NotebookPen, label: t("journalTotalEntries"), value: insights.totalEntries }
  ];

  return (
    <div className="mb-8 space-y-4">
      {insights.onThisDay.length > 0 ? (
        <section className="rounded-2xl border border-[#f4d875] bg-[#fff8dc] p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[#8a4b00]">
            <CalendarHeart size={17} aria-hidden />
            {t("journalOnThisDay")}
          </h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {insights.onThisDay.map((entry) => {
              const years = Number(insights.today.slice(0, 4)) - Number(entry.entryDate.slice(0, 4));
              return (
                <li key={entry.id}>
                  <Link
                    href={`/journal/${entry.entryDate.slice(0, 7)}`}
                    className="block rounded-xl bg-white/80 px-3.5 py-3 transition hover:bg-white hover:shadow-sm"
                  >
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#b06000]">
                      {t("journalYearsAgo").replace("{count}", String(years))}
                      {entry.mood ? <span aria-hidden>{getMoodEmoji(entry.mood)}</span> : null}
                    </p>
                    <p className="mt-1 line-clamp-2 whitespace-pre-wrap break-words text-sm text-[#3c4043] [overflow-wrap:anywhere]">
                      {excerpt(entry.title, entry.content)}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section className="rounded-2xl border border-[#e0e0e0] bg-white p-4 shadow-sm">
        <div className="grid grid-cols-3 gap-2">
          {stats.map(({ key, icon: Icon, label, value }) => (
            <div key={key} className="rounded-xl bg-[#f8fafd] px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#5f6368]">
                <Icon size={14} aria-hidden className={key === "current" && value > 0 ? "text-[#e37400]" : undefined} />
                <span className="truncate">{label}</span>
              </p>
              <p className="mt-0.5 text-xl font-medium tabular-nums text-[#202124]">{value}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 overflow-x-auto pb-1">
          <div className="inline-flex flex-col gap-1">
            <div className="flex gap-[3px] pl-0.5 text-[10px] text-[#80868b]">
              {columns.map((days, index) => {
                const first = days[0];
                const showMonth = index === 0 || first.slice(5, 7) !== columns[index - 1][0].slice(5, 7);
                return (
                  <span key={first} className="w-[11px] shrink-0 overflow-visible whitespace-nowrap">
                    {showMonth && index < weeks - 2 ? monthFormatter.format(new Date(`${first}T00:00:00Z`)) : ""}
                  </span>
                );
              })}
            </div>
            <div className="flex gap-[3px]" role="img" aria-label={t("journalActivity")}>
              {columns.map((days) => (
                <div key={days[0]} className="flex flex-col gap-[3px]">
                  {days.map((date) => {
                    const isFuture = date > insights.today;
                    const hasEntry = activity.has(date);
                    const mood = activity.get(date) ?? null;
                    const color = hasEntry ? (mood ? moodColors[mood] : noMoodColor) : emptyColor;
                    const label = `${dayFormatter.format(new Date(`${date}T00:00:00Z`))}${hasEntry ? ` · ${mood ? getMoodEmoji(mood) : "✓"}` : ""}`;
                    return (
                      <span
                        key={date}
                        title={isFuture ? undefined : label}
                        className="h-[11px] w-[11px] rounded-[3px]"
                        style={{ backgroundColor: isFuture ? "transparent" : color }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#5f6368]">
          <span className="inline-flex items-center gap-1">
            <span className="h-[10px] w-[10px] rounded-[3px]" style={{ backgroundColor: emptyColor }} />
            {t("journalNoEntry")}
          </span>
          <span className="inline-flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((mood) => (
              <span key={mood} className="h-[10px] w-[10px] rounded-[3px]" style={{ backgroundColor: moodColors[mood] }} />
            ))}
            {t("journalMoodScale")}
          </span>
        </p>
      </section>
    </div>
  );
}
