"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { keepFocusInside } from "@/components/ui/overlay-focus";
import { useMobileOverlay } from "@/components/ui/use-mobile-overlay";
import { Clock, Globe, LoaderCircle, RotateCcw, Sliders, X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  getJobSettingsAction,
  resetJobSettingsAction,
  updateJobSettingsAction
} from "@/app/actions/job-settings-actions";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { DEFAULT_JOB_SETTINGS, type JobSettingsData } from "@/lib/jobs/settings";

type JobSettingsModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

export function JobSettingsModal({ isOpen, onClose }: JobSettingsModalProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const [settings, setSettings] = useState<JobSettingsData>(DEFAULT_JOB_SETTINGS);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [isSaving, startSaveTransition] = useTransition();
  const [isResetting, startResetTransition] = useTransition();
  const modalRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  useMobileOverlay(overlayRef, modalRef, undefined, isOpen);

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    void getJobSettingsAction().then((result) => {
      if (!active) return;
      setLoading(false);
      if (result.ok) {
        setSettings(result.settings);
      } else {
        setIsError(true);
        setMessage(result.error);
      }
    });

    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setIsError(false);

    startSaveTransition(async () => {
      const result = await updateJobSettingsAction(settings);
      if (result.ok) {
        setSettings(result.settings);
        setMessage(t("jobSettingsSaved"));
        router.refresh();
      } else {
        setIsError(true);
        setMessage(result.error);
      }
    });
  }

  function handleReset() {
    setMessage("");
    setIsError(false);

    startResetTransition(async () => {
      const result = await resetJobSettingsAction();
      if (result.ok) {
        setSettings(result.settings);
        setMessage(t("jobSettingsResetSuccess"));
        router.refresh();
      } else {
        setIsError(true);
        setMessage(result.error);
      }
    });
  }

  return createPortal(
    <div ref={overlayRef} className="keep-mobile-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs animate-page-in max-sm:p-0">
      <div
        ref={modalRef}
        className="keep-mobile-form w-full max-w-lg border border-[#dadce0] bg-white shadow-2xl transition-all outline-none max-sm:flex max-sm:h-full max-sm:flex-col sm:rounded-2xl"
        tabIndex={-1}
        onKeyDown={keepFocusInside}
        role="dialog"
        aria-modal="true"
        aria-labelledby="job-settings-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#dadce0] px-6 py-4 max-sm:shrink-0 max-sm:px-3 max-sm:py-2">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#e8f0fe] text-[#1a73e8]">
              <Sliders size={18} />
            </span>
            <h2 id="job-settings-title" className="text-base font-semibold text-[#202124]">
              {t("jobSettingsTitle")}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 max-sm:h-11 max-sm:w-11 shrink-0 items-center justify-center rounded-full text-[#5f6368] transition hover:bg-[#f1f3f4]"
            aria-label={t("close")}
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <LoaderCircle size={28} className="animate-spin text-[#1a73e8]" />
          </div>
        ) : (
          <form onSubmit={handleSave} className="max-sm:flex max-sm:min-h-0 max-sm:flex-1 max-sm:flex-col">
            <div className="space-y-6 overflow-y-auto px-6 py-5 max-sm:min-h-0 max-sm:flex-1 max-sm:overscroll-contain max-sm:px-3 sm:max-h-[70vh]">
              {/* Section 1: Cron / Sync Interval */}
              <div className="rounded-xl border border-[#e8eaed] bg-[#f8fafd] p-4">
                <div className="flex items-center gap-2 text-sm font-medium text-[#202124]">
                  <Clock size={16} className="text-[#1a73e8]" />
                  <span>{t("jobSettingsCronTitle")}</span>
                </div>
                <p className="mt-1 text-xs text-[#5f6368]">
                  {t("jobSettingsCronDesc")}
                </p>

                <div className="mt-3">
                  <label
                    htmlFor="cronIntervalHours"
                    className="block text-xs font-medium text-[#3c4043]"
                  >
                    {t("jobSettingsCronIntervalHours")}
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      id="cronIntervalHours"
                      type="number"
                      min={1}
                      max={168}
                      value={settings.cronIntervalHours}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          cronIntervalHours: Number(e.target.value) || 1
                        }))
                      }
                      className="w-28 rounded-lg border border-[#dadce0] bg-white px-3 py-1.5 text-sm text-[#202124] focus:border-[#1a73e8] focus:outline-none focus:ring-1 focus:ring-[#1a73e8]"
                    />
                    <span className="text-xs text-[#5f6368]">{t("hoursUnit")}</span>
                  </div>
                </div>
              </div>

              {/* Section 2: HiringCafe Search URL */}
              <div className="rounded-xl border border-[#e8eaed] bg-[#f8fafd] p-4">
                <div className="flex items-center gap-2 text-sm font-medium text-[#202124]">
                  <Globe size={16} className="text-[#1a73e8]" />
                  <span>{t("jobSettingsHiringCafeTitle")}</span>
                </div>
                <p className="mt-1 text-xs text-[#5f6368]">
                  {t("jobSettingsHiringCafeDesc")}
                </p>

                <div className="mt-3">
                  <label
                    htmlFor="hiringCafeUrl"
                    className="block text-xs font-medium text-[#3c4043]"
                  >
                    {t("jobSettingsHiringCafeUrlLabel")}
                  </label>
                  <input
                    id="hiringCafeUrl"
                    type="url"
                    value={settings.hiringCafeUrl}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        hiringCafeUrl: e.target.value
                      }))
                    }
                    placeholder="https://hiringcafe.com/?searchState=..."
                    className="mt-1 w-full rounded-lg border border-[#dadce0] bg-white px-3 py-1.5 text-xs text-[#202124] focus:border-[#1a73e8] focus:outline-none focus:ring-1 focus:ring-[#1a73e8]"
                  />
                </div>
              </div>

              {/* Section 2: Rate Limits */}
              <div className="space-y-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5f6368]">
                  {t("jobSettingsRateLimitsTitle")}
                </h3>

                {/* Force Refresh Rate Limit */}
                <div className="rounded-xl border border-[#dadce0] p-4">
                  <span className="text-sm font-medium text-[#202124]">
                    {t("jobSettingsForceRateLimitTitle")}
                  </span>
                  <p className="mt-0.5 text-xs text-[#5f6368]">
                    {t("jobSettingsForceRateLimitDesc")}
                  </p>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="rateLimitForceMaxReq"
                        className="block text-xs font-medium text-[#3c4043]"
                      >
                        {t("jobSettingsMaxRequests")}
                      </label>
                      <input
                        id="rateLimitForceMaxReq"
                        type="number"
                        min={1}
                        max={100}
                        value={settings.rateLimitForceMaxReq}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            rateLimitForceMaxReq: Number(e.target.value) || 1
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-[#dadce0] bg-white px-3 py-1.5 text-sm text-[#202124] focus:border-[#1a73e8] focus:outline-none focus:ring-1 focus:ring-[#1a73e8]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="rateLimitForceWindowSec"
                        className="block text-xs font-medium text-[#3c4043]"
                      >
                        {t("jobSettingsWindowSeconds")}
                      </label>
                      <input
                        id="rateLimitForceWindowSec"
                        type="number"
                        min={5}
                        max={3600}
                        value={settings.rateLimitForceWindowSec}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            rateLimitForceWindowSec: Number(e.target.value) || 5
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-[#dadce0] bg-white px-3 py-1.5 text-sm text-[#202124] focus:border-[#1a73e8] focus:outline-none focus:ring-1 focus:ring-[#1a73e8]"
                      />
                    </div>
                  </div>
                </div>

                {/* Auto Refresh Rate Limit */}
                <div className="rounded-xl border border-[#dadce0] p-4">
                  <span className="text-sm font-medium text-[#202124]">
                    {t("jobSettingsAutoRateLimitTitle")}
                  </span>
                  <p className="mt-0.5 text-xs text-[#5f6368]">
                    {t("jobSettingsAutoRateLimitDesc")}
                  </p>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="rateLimitAutoMaxReq"
                        className="block text-xs font-medium text-[#3c4043]"
                      >
                        {t("jobSettingsMaxRequests")}
                      </label>
                      <input
                        id="rateLimitAutoMaxReq"
                        type="number"
                        min={1}
                        max={500}
                        value={settings.rateLimitAutoMaxReq}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            rateLimitAutoMaxReq: Number(e.target.value) || 1
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-[#dadce0] bg-white px-3 py-1.5 text-sm text-[#202124] focus:border-[#1a73e8] focus:outline-none focus:ring-1 focus:ring-[#1a73e8]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="rateLimitAutoWindowSec"
                        className="block text-xs font-medium text-[#3c4043]"
                      >
                        {t("jobSettingsWindowSeconds")}
                      </label>
                      <input
                        id="rateLimitAutoWindowSec"
                        type="number"
                        min={5}
                        max={3600}
                        value={settings.rateLimitAutoWindowSec}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            rateLimitAutoWindowSec: Number(e.target.value) || 5
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-[#dadce0] bg-white px-3 py-1.5 text-sm text-[#202124] focus:border-[#1a73e8] focus:outline-none focus:ring-1 focus:ring-[#1a73e8]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Status Message */}
              {message ? (
                <p
                  role="status"
                  className={[
                    "rounded-lg px-3 py-2 text-xs",
                    isError ? "bg-[#fce8e6] text-[#d93025]" : "bg-[#e6f4ea] text-[#188038]"
                  ].join(" ")}
                >
                  {message}
                </p>
              ) : null}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-[#dadce0] px-6 py-3 max-sm:shrink-0 max-sm:flex-wrap max-sm:gap-x-2 max-sm:px-3 max-sm:pt-1 max-sm:pb-[max(0.25rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                disabled={isResetting || isSaving}
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 text-xs font-medium max-sm:min-h-11 text-[#5f6368] transition hover:text-[#202124] disabled:opacity-50"
              >
                {isResetting ? (
                  <LoaderCircle size={14} className="animate-spin" />
                ) : (
                  <RotateCcw size={14} />
                )}
                <span>{t("resetToDefaults")}</span>
              </button>

              <div className="flex items-center gap-2 max-sm:ml-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full px-4 py-2 max-sm:min-h-11 text-sm font-medium text-[#5f6368] transition hover:bg-[#f1f3f4]"
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  disabled={isSaving || isResetting}
                  className="inline-flex items-center gap-1.5 rounded-full max-sm:min-h-11 bg-[#1a73e8] px-5 py-2 text-sm font-medium text-white transition hover:bg-[#1557b0] disabled:opacity-60"
                >
                  {isSaving ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : null}
                  <span>{isSaving ? t("saving") : t("save")}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
