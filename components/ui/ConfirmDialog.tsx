"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState
} from "react";
import { createPortal } from "react-dom";
import { AlertTriangle } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";

type ConfirmDialogOptions = {
  message: string;
  title?: string;
  confirmLabel?: string;
};

type PendingConfirmation = ConfirmDialogOptions & {
  resolve: (confirmed: boolean) => void;
};

const ConfirmDialogContext = createContext<
  ((options: ConfirmDialogOptions) => Promise<boolean>) | null
>(null);

export function ConfirmDialogProvider({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const [pending, setPending] = useState<PendingConfirmation | null>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);

  const confirm = useCallback((options: ConfirmDialogOptions) => {
    return new Promise<boolean>((resolve) => {
      setPending((current) => {
        current?.resolve(false);
        return { ...options, resolve };
      });
    });
  }, []);

  const close = useCallback((confirmed: boolean) => {
    setPending((current) => {
      current?.resolve(confirmed);
      return null;
    });
  }, []);

  useEffect(() => {
    if (!pending) return;

    previousActiveElementRef.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cancelButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        close(false);
        return;
      }

      if (event.key === "Tab") {
        const focusableElements = dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!focusableElements?.length) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        if (event.shiftKey && document.activeElement === firstElement) {
          event.preventDefault();
          lastElement.focus();
        } else if (!event.shiftKey && document.activeElement === lastElement) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousActiveElementRef.current?.focus();
    };
  }, [close, pending]);

  return (
    <ConfirmDialogContext.Provider value={confirm}>
      {children}
      {pending
        ? createPortal(
            <div
              className="keep-panel fixed inset-0 z-[100] grid place-items-center bg-black/40 p-4 animate-fade-in"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) close(false);
              }}
            >
              <section
                ref={dialogRef}
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="confirm-dialog-title"
                aria-describedby="confirm-dialog-description"
                className="w-full max-w-md max-sm:max-h-[calc(100dvh-2rem)] max-sm:overflow-y-auto max-sm:overscroll-contain rounded-2xl border border-[#dadce0] bg-white p-6 shadow-[0_18px_52px_rgba(32,33,36,0.3)] animate-page-in"
              >
                <div className="flex items-start gap-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#fce8e6] text-[#d93025]">
                    <AlertTriangle size={21} aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <h2 id="confirm-dialog-title" className="text-lg font-medium text-[#202124]">
                      {pending.title ?? t("confirmationTitle")}
                    </h2>
                    <p id="confirm-dialog-description" className="mt-2 text-sm leading-6 text-[#5f6368] max-sm:[overflow-wrap:anywhere]">
                      {pending.message}
                    </p>
                  </div>
                </div>
                <div className="mt-6 flex justify-end gap-2 max-sm:flex-wrap">
                  <button
                    ref={cancelButtonRef}
                    type="button"
                    className="rounded-full px-4 py-2 max-sm:min-h-11 text-sm font-medium text-[#3c4043] transition hover:bg-[#f1f3f4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a73e8]"
                    onClick={() => close(false)}
                  >
                    {t("cancel")}
                  </button>
                  <button
                    type="button"
                    className="rounded-full bg-[#d93025] px-4 py-2 max-sm:min-h-11 text-sm font-medium text-white transition hover:bg-[#b3261e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a73e8]"
                    onClick={() => close(true)}
                  >
                    {pending.confirmLabel ?? t("confirm")}
                  </button>
                </div>
              </section>
            </div>,
            document.body
          )
        : null}
    </ConfirmDialogContext.Provider>
  );
}

export function useConfirmDialog() {
  const confirm = useContext(ConfirmDialogContext);

  if (!confirm) {
    throw new Error("useConfirmDialog must be used inside ConfirmDialogProvider");
  }

  return confirm;
}
