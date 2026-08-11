"use client";

import { useLanguage } from "@/components/providers/LanguageProvider";

type NoteTimestampProps = {
  createdAt: Date;
  updatedAt: Date;
};

function isSameDay(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

export function NoteTimestamp({ createdAt, updatedAt }: NoteTimestampProps) {
  const { language, t } = useLanguage();
  const createdDate = new Date(createdAt);
  const updatedDate = new Date(updatedAt);
  const now = new Date();
  const updatedText = new Intl.DateTimeFormat(
    language,
    isSameDay(updatedDate, now)
      ? { hour: "2-digit", minute: "2-digit" }
      : updatedDate.getFullYear() === now.getFullYear()
        ? { day: "numeric", month: "short" }
        : { day: "numeric", month: "short", year: "numeric" },
  ).format(updatedDate);
  const createdText = new Intl.DateTimeFormat(language, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(createdDate);
  const createdLabel = `${t("createdAt")}: ${createdText}`;

  return (
    <span
      tabIndex={0}
      title={createdLabel}
      aria-label={`${t("lastEdited")}: ${updatedText}. ${createdLabel}`}
      className="group/timestamp relative inline-flex cursor-default rounded px-1 py-0.5 text-xs text-[#5f6368] outline-none focus-visible:ring-2 focus-visible:ring-[#1a73e8]"
    >
      {t("lastEdited")}: {updatedText}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-[calc(100%+6px)] right-0 z-50 hidden whitespace-nowrap rounded bg-[#3c4043] px-2.5 py-1.5 text-xs font-medium text-white shadow-md group-hover/timestamp:block group-focus/timestamp:block"
      >
        {createdLabel}
      </span>
    </span>
  );
}
