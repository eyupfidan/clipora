"use client";

import { Download, File, LoaderCircle, X } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";

export type NoteAttachmentItem = { id: string; name: string; size: number; href: string; progress?: number; uploading?: boolean };

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function NoteAttachmentList({ items, onRemove, className = "" }: { items: NoteAttachmentItem[]; onRemove?: (id: string) => void; className?: string }) {
  const { t } = useLanguage();
  if (items.length === 0) return null;

  return (
    <div className={`space-y-2 ${className}`}>
      {items.map((item) => (
        <div
          key={item.id}
          className="flex items-center gap-3 rounded-lg border border-black/10 bg-white/55 px-3 py-2"
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          <File size={19} className="shrink-0 text-[#5f6368]" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="min-w-0 flex-1 truncate text-sm text-[#202124]" title={item.name}>{item.name}</p>
              {item.uploading && item.progress !== 100 ? <LoaderCircle size={14} className="shrink-0 animate-spin text-[#f9ab00]" aria-hidden="true" /> : null}
              {item.progress !== undefined ? <span className="shrink-0 text-xs tabular-nums text-[#5f6368]">{item.progress}%</span> : null}
            </div>
            {item.progress !== undefined ? (
              <div
                role="progressbar"
                aria-label={item.name}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={item.progress}
                className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/10"
              >
                <div className="h-full rounded-full bg-[#f9ab00] transition-[width] duration-200" style={{ width: `${item.progress}%` }} />
              </div>
            ) : <p className="text-xs text-[#5f6368]">{formatFileSize(item.size)}</p>}
          </div>
          <a href={item.href} download={item.name} aria-label={t("downloadFile")} title={t("downloadFile")} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#5f6368] hover:bg-black/10">
            <Download size={17} />
          </a>
          {onRemove ? (
            <button type="button" aria-label={t("removeFile")} title={t("removeFile")} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#5f6368] hover:bg-black/10" onClick={() => onRemove(item.id)}>
              <X size={17} />
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}
