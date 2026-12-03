"use client";

import { Download, HardDrive, ImageIcon, Paperclip } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import type { StorageUsage } from "@/lib/storage/usage";

function formatBytes(bytes: number, language: string) {
  const units = [
    ["gigabyte", 1024 ** 3],
    ["megabyte", 1024 ** 2],
    ["kilobyte", 1024]
  ] as const;
  const [unit, divisor] = units.find(([, size]) => bytes >= size) ?? ["byte", 1];

  return new Intl.NumberFormat(language, {
    style: "unit",
    unit,
    unitDisplay: "short",
    maximumFractionDigits: unit === "byte" || unit === "kilobyte" ? 0 : 1
  }).format(bytes / divisor);
}

export function StorageUsageSection({ id, usage }: { id?: string; usage: StorageUsage }) {
  const { t, language } = useLanguage();
  const imageShare = usage.totalBytes > 0 ? (usage.imageBytes / usage.totalBytes) * 100 : 0;

  const rows = [
    {
      key: "images",
      icon: <ImageIcon size={15} aria-hidden />,
      label: t("accountStorageImages").replace("{count}", String(usage.imageCount)),
      bytes: usage.imageBytes,
      color: "bg-[#fbbc04]"
    },
    {
      key: "files",
      icon: <Paperclip size={15} aria-hidden />,
      label: t("accountStorageFiles").replace("{count}", String(usage.attachmentCount)),
      bytes: usage.attachmentBytes,
      color: "bg-[#1a73e8]"
    }
  ];

  return (
    <section id={id} className="scroll-mt-32 lg:scroll-mt-24 rounded-2xl border border-[#e0e0e0] bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start gap-2.5">
        <HardDrive size={18} className="mt-0.5 shrink-0 text-[#5f6368]" />
        <div>
          <h2 className="text-base font-medium text-[#202124]">{t("accountStorageTitle")}</h2>
          <p className="mt-0.5 text-xs text-[#5f6368]">{t("accountStorageDesc")}</p>
        </div>
      </div>

      <p className="mt-5 text-2xl font-medium text-[#202124]">
        {formatBytes(usage.totalBytes, language)}
      </p>

      <div
        className="mt-3 flex h-2 overflow-hidden rounded-full bg-[#f1f3f4]"
        role="img"
        aria-label={t("accountStorageTitle")}
      >
        {usage.totalBytes > 0 ? (
          <>
            <span className="h-full bg-[#fbbc04]" style={{ width: `${imageShare}%` }} />
            <span className="h-full flex-1 bg-[#1a73e8]" />
          </>
        ) : null}
      </div>

      <ul className="mt-4 space-y-2 text-sm">
        {rows.map((row) => (
          <li key={row.key} className="flex items-center justify-between gap-3 text-[#3c4043]">
            <span className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${row.color}`} aria-hidden />
              <span className="text-[#5f6368]">{row.icon}</span>
              {row.label}
            </span>
            <span className="tabular-nums text-[#5f6368]">{formatBytes(row.bytes, language)}</span>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e8eaed] bg-[#f8fafd] px-4 py-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#202124]">{t("accountBackupTitle")}</p>
          <p className="mt-0.5 text-xs text-[#5f6368]">{t("accountBackupDesc")}</p>
        </div>
        <a
          href="/api/export"
          download
          className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full bg-[#202124] px-4 text-sm font-medium text-white transition hover:bg-[#3c4043]"
        >
          <Download size={16} aria-hidden />
          {t("accountBackupDownload")}
        </a>
      </div>
    </section>
  );
}
