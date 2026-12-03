"use client";

import { Check, Copy, Link2, LoaderCircle } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { disableNoteShare, enableNoteShare, getNoteShare, type NoteShareState } from "@/app/actions/share-actions";
import { useLanguage } from "@/components/providers/LanguageProvider";
import type { ShareExpiryDays } from "@/lib/notes/share";

const expiryOptions: Array<{ days: ShareExpiryDays; key: "shareExpiryNever" | "shareExpiry1d" | "shareExpiry7d" | "shareExpiry30d" }> = [
  { days: 0, key: "shareExpiryNever" },
  { days: 1, key: "shareExpiry1d" },
  { days: 7, key: "shareExpiry7d" },
  { days: 30, key: "shareExpiry30d" }
];

export function ShareNoteButton({ noteId, disabled }: { noteId: string; disabled?: boolean }) {
  const { t, language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [share, setShare] = useState<NoteShareState | null>(null);
  const [expiry, setExpiry] = useState<ShareExpiryDays>(0);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();
  const url = share?.token && typeof window !== "undefined" ? `${window.location.origin}/s/${share.token}` : "";

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [isOpen]);

  function run(action: () => ReturnType<typeof getNoteShare>) {
    setError("");
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) setShare(result.share);
        else setError(t("shareError"));
      } catch {
        setError(t("shareError"));
      }
    });
  }

  function toggle() {
    const next = !isOpen;
    setIsOpen(next);
    setCopied(false);
    if (next) run(() => getNoteShare(noteId));
  }

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError(t("shareError"));
    }
  }

  const expiresText = share?.expiresAt
    ? t("shareExpiresOn").replace(
        "{date}",
        new Date(share.expiresAt).toLocaleString(language, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
      )
    : t("shareNeverExpires");

  return (
    <>
      <button
        type="button"
        aria-label={t("shareNote")}
        title={t("shareNote")}
        aria-expanded={isOpen}
        className={[
          "grid h-9 w-9 max-sm:h-11 max-sm:w-11 place-items-center rounded-full text-[#5f6368] transition hover:bg-black/10 hover:text-[#202124]",
          share?.token ? "text-[#1a73e8]" : ""
        ].join(" ")}
        onClick={toggle}
        disabled={disabled}
      >
        <Link2 size={18} />
      </button>

      {isOpen ? createPortal(
        <div
          className="fixed inset-0 z-[110] grid place-items-center bg-black/30 p-4 animate-fade-in"
          onMouseDown={(event) => {
            event.stopPropagation();
            if (event.target === event.currentTarget) setIsOpen(false);
          }}
          onKeyDown={(event) => event.stopPropagation()}
        >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("shareNoteTitle")}
          className="w-full max-w-sm rounded-2xl border border-[#dadce0] bg-white p-5 text-left text-sm text-[#202124] shadow-lg animate-modal-panel-in"
        >
          <p className="font-medium">{t("shareNoteTitle")}</p>
          <p className="mt-1 text-xs text-[#5f6368]">{t("shareNoteDescription")}</p>

          {share === null ? (
            <div className="mt-4 flex justify-center text-[#5f6368]">
              <LoaderCircle size={18} className="animate-spin" aria-hidden />
            </div>
          ) : share.token ? (
            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={url}
                  aria-label={t("shareNoteTitle")}
                  onFocus={(event) => event.currentTarget.select()}
                  className="h-9 min-w-0 flex-1 rounded-lg border border-[#dadce0] bg-[#f8fafd] px-2.5 text-xs text-[#3c4043] outline-none"
                />
                <button
                  type="button"
                  onClick={copy}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#1a73e8] px-3 text-xs font-medium text-white transition hover:bg-[#1765cc]"
                >
                  {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
                  {copied ? t("shareLinkCopied") : t("shareCopyLink")}
                </button>
              </div>
              <p className="text-xs text-[#5f6368]">{expiresText}</p>
              <button
                type="button"
                disabled={isPending}
                onClick={() => run(() => disableNoteShare(noteId))}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#dadce0] px-3 text-xs font-medium text-[#c5221f] transition hover:bg-[#fce8e6] disabled:opacity-50"
              >
                {isPending ? <LoaderCircle size={13} className="animate-spin" aria-hidden /> : null}
                {t("shareStopSharing")}
              </button>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <label className="block text-xs font-medium text-[#3c4043]">
                {t("shareExpiryLabel")}
                <select
                  value={expiry}
                  onChange={(event) => setExpiry(Number(event.target.value) as ShareExpiryDays)}
                  className="mt-1.5 h-9 w-full rounded-lg border border-[#dadce0] bg-white px-2.5 text-sm text-[#202124] outline-none focus:border-[#1a73e8]"
                >
                  {expiryOptions.map((option) => (
                    <option key={option.days} value={option.days}>
                      {t(option.key)}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                disabled={isPending}
                onClick={() => run(() => enableNoteShare(noteId, expiry))}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-[#1a73e8] px-4 text-sm font-medium text-white transition hover:bg-[#1765cc] disabled:opacity-60"
              >
                {isPending ? <LoaderCircle size={15} className="animate-spin" aria-hidden /> : <Link2 size={15} aria-hidden />}
                {t("shareCreateLink")}
              </button>
            </div>
          )}

          {error ? <p role="alert" className="mt-3 text-xs text-[#c5221f]">{error}</p> : null}
        </div>
        </div>,
        document.body
      ) : null}
    </>
  );
}
