"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { keepFocusInside } from "@/components/ui/overlay-focus";
import { useMobileOverlay } from "@/components/ui/use-mobile-overlay";
import {
  Clock,
  ExternalLink,
  Globe,
  Info,
  Link2,
  LoaderCircle,
  RotateCcw,
  Search,
  Sliders,
  SlidersHorizontal,
  X
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  getJobSettingsAction,
  resetJobSettingsAction,
  updateJobSettingsAction
} from "@/app/actions/job-settings-actions";
import { useLanguage } from "@/components/providers/LanguageProvider";
import {
  buildHiringCafeUrl,
  parseHiringCafeUrl,
  type CommitmentTypeOption,
  type DatePostedOption,
  type HiringCafeFilters,
  type SeniorityLevelOption,
  type WorkplaceTypeOption
} from "@/lib/jobs/hiringcafe-url";
import { DEFAULT_JOB_SETTINGS, type JobSettingsData } from "@/lib/jobs/settings";

type JobSettingsModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

export function JobSettingsModal({ isOpen, onClose }: JobSettingsModalProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const [settings, setSettings] = useState<JobSettingsData>(DEFAULT_JOB_SETTINGS);
  const [hiringCafeMode, setHiringCafeMode] = useState<"filters" | "url">("filters");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [isSaving, startSaveTransition] = useTransition();
  const [isResetting, startResetTransition] = useTransition();
  const modalRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  useMobileOverlay(overlayRef, modalRef, undefined, isOpen);

  const parsedHiringCafe = useMemo(
    () => parseHiringCafeUrl(settings.hiringCafeUrl),
    [settings.hiringCafeUrl]
  );

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    void getJobSettingsAction().then((result) => {
      if (!active) return;
      setLoading(false);
      setMessage("");
      setIsError(false);
      if (result.ok) {
        setSettings(result.settings);
        const parsed = parseHiringCafeUrl(result.settings.hiringCafeUrl);
        setHiringCafeMode(
          parsed.isSupportedUrl || !result.settings.hiringCafeUrl.trim() ? "filters" : "url"
        );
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

  function updateFilterField<K extends keyof HiringCafeFilters>(
    field: K,
    value: HiringCafeFilters[K]
  ) {
    const nextFilters: HiringCafeFilters = {
      ...parsedHiringCafe.filters,
      [field]: value
    };
    const nextUrl = buildHiringCafeUrl(nextFilters, parsedHiringCafe.extraState, field);
    setSettings((prev) => ({ ...prev, hiringCafeUrl: nextUrl }));
  }

  function clearExtraFilters() {
    const nextUrl = buildHiringCafeUrl(parsedHiringCafe.filters, {});
    setSettings((prev) => ({ ...prev, hiringCafeUrl: nextUrl }));
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setIsError(false);

    const trimmedUrl = settings.hiringCafeUrl.trim();
    if (!trimmedUrl.startsWith("http://") && !trimmedUrl.startsWith("https://")) {
      setIsError(true);
      setMessage(t("jobSettingsInvalidUrl"));
      return;
    }

    const normalizedUrl = parsedHiringCafe.isSupportedUrl
      ? buildHiringCafeUrl(
          {
            ...parsedHiringCafe.filters,
            searchQuery: parsedHiringCafe.filters.searchQuery.trim()
          },
          parsedHiringCafe.extraState
        )
      : trimmedUrl;

    const payload: JobSettingsData = {
      ...settings,
      hiringCafeUrl: normalizedUrl
    };

    startSaveTransition(async () => {
      const result = await updateJobSettingsAction(payload);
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
        setHiringCafeMode("filters");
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

              {/* Section 2: HiringCafe Job Filters & Search URL */}
              <div className="rounded-xl border border-[#e8eaed] bg-[#f8fafd] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#202124]">
                    <Globe size={16} className="shrink-0 text-[#1a73e8]" />
                    <span>{t("jobSettingsHiringCafeTitle")}</span>
                  </div>

                  {/* Mode Switcher: Visual Filters vs Search URL */}
                  <div
                    role="tablist"
                    aria-label={t("jobSettingsHiringCafeTitle")}
                    className="inline-flex rounded-lg border border-[#dadce0] bg-white p-0.5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={hiringCafeMode === "filters"}
                      onClick={() => setHiringCafeMode("filters")}
                      className={[
                        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition",
                        hiringCafeMode === "filters"
                          ? "bg-[#e8f0fe] text-[#1a73e8]"
                          : "text-[#5f6368] hover:text-[#202124]"
                      ].join(" ")}
                    >
                      <SlidersHorizontal size={12} aria-hidden />
                      <span>{t("jobSettingsTabFilters")}</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={hiringCafeMode === "url"}
                      onClick={() => setHiringCafeMode("url")}
                      className={[
                        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition",
                        hiringCafeMode === "url"
                          ? "bg-[#e8f0fe] text-[#1a73e8]"
                          : "text-[#5f6368] hover:text-[#202124]"
                      ].join(" ")}
                    >
                      <Link2 size={12} aria-hidden />
                      <span>{t("jobSettingsTabSearchUrl")}</span>
                    </button>
                  </div>
                </div>

                <p className="mt-1.5 text-xs text-[#5f6368]">
                  {t("jobSettingsHiringCafeDesc")}
                </p>

                {hiringCafeMode === "filters" ? (
                  <div className="mt-4 space-y-3">
                    {/* Keyword / Role */}
                    <div>
                      <label
                        htmlFor="hiringCafeKeyword"
                        className="block text-xs font-medium text-[#3c4043]"
                      >
                        {t("jobSettingsKeywordLabel")}
                      </label>
                      <div className="relative mt-1">
                        <Search
                          size={14}
                          aria-hidden
                          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#5f6368]"
                        />
                        <input
                          id="hiringCafeKeyword"
                          type="text"
                          value={parsedHiringCafe.filters.searchQuery}
                          onChange={(e) => updateFilterField("searchQuery", e.target.value)}
                          placeholder={t("jobSettingsKeywordPlaceholder")}
                          className="w-full rounded-lg border border-[#dadce0] bg-white py-2 pr-8 pl-8 text-xs text-[#202124] focus:border-[#1a73e8] focus:outline-none focus:ring-1 focus:ring-[#1a73e8]"
                        />
                        {parsedHiringCafe.filters.searchQuery ? (
                          <button
                            type="button"
                            onClick={() => updateFilterField("searchQuery", "")}
                            aria-label={t("close")}
                            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-0.5 text-[#5f6368] transition hover:bg-[#f1f3f4] hover:text-[#202124]"
                          >
                            <X size={13} />
                          </button>
                        ) : null}
                      </div>
                    </div>

                    {/* Dropdown Filters */}
                    <div className="grid gap-3 sm:grid-cols-2">
                      {/* Workplace */}
                      <div>
                        <label
                          htmlFor="hiringCafeWorkplace"
                          className="block text-xs font-medium text-[#3c4043]"
                        >
                          {t("jobSettingsWorkplaceLabel")}
                        </label>
                        <select
                          id="hiringCafeWorkplace"
                          value={parsedHiringCafe.filters.workplaceType}
                          onChange={(e) =>
                            updateFilterField(
                              "workplaceType",
                              e.target.value as WorkplaceTypeOption
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-[#dadce0] bg-white px-2.5 py-2 text-xs text-[#202124] focus:border-[#1a73e8] focus:outline-none focus:ring-1 focus:ring-[#1a73e8]"
                        >
                          <option value="">{t("jobSettingsFilterAll")}</option>
                          <option value="Remote">{t("jobSettingsWorkplaceRemote")}</option>
                          <option value="Hybrid">{t("jobSettingsWorkplaceHybrid")}</option>
                          <option value="Onsite">{t("jobSettingsWorkplaceOnsite")}</option>
                        </select>
                      </div>

                      {/* Job Type / Commitment */}
                      <div>
                        <label
                          htmlFor="hiringCafeCommitment"
                          className="block text-xs font-medium text-[#3c4043]"
                        >
                          {t("jobSettingsCommitmentLabel")}
                        </label>
                        <select
                          id="hiringCafeCommitment"
                          value={parsedHiringCafe.filters.commitmentType}
                          onChange={(e) =>
                            updateFilterField(
                              "commitmentType",
                              e.target.value as CommitmentTypeOption
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-[#dadce0] bg-white px-2.5 py-2 text-xs text-[#202124] focus:border-[#1a73e8] focus:outline-none focus:ring-1 focus:ring-[#1a73e8]"
                        >
                          <option value="">{t("jobSettingsFilterAll")}</option>
                          <option value="Full Time">{t("jobSettingsCommitmentFullTime")}</option>
                          <option value="Part Time">{t("jobSettingsCommitmentPartTime")}</option>
                          <option value="Contract">{t("jobSettingsCommitmentContract")}</option>
                          <option value="Internship">{t("jobSettingsCommitmentInternship")}</option>
                        </select>
                      </div>

                      {/* Experience Level */}
                      <div>
                        <label
                          htmlFor="hiringCafeSeniority"
                          className="block text-xs font-medium text-[#3c4043]"
                        >
                          {t("jobSettingsSeniorityLabel")}
                        </label>
                        <select
                          id="hiringCafeSeniority"
                          value={parsedHiringCafe.filters.seniorityLevel}
                          onChange={(e) =>
                            updateFilterField(
                              "seniorityLevel",
                              e.target.value as SeniorityLevelOption
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-[#dadce0] bg-white px-2.5 py-2 text-xs text-[#202124] focus:border-[#1a73e8] focus:outline-none focus:ring-1 focus:ring-[#1a73e8]"
                        >
                          <option value="">{t("jobSettingsFilterAll")}</option>
                          <option value="No Prior Experience Required">
                            {t("jobSettingsSeniorityNoExp")}
                          </option>
                          <option value="Entry Level">{t("jobSettingsSeniorityEntry")}</option>
                          <option value="Mid Level">{t("jobSettingsSeniorityMid")}</option>
                          <option value="Senior Level">{t("jobSettingsSenioritySenior")}</option>
                        </select>
                      </div>

                      {/* Date Posted */}
                      <div>
                        <label
                          htmlFor="hiringCafeDatePosted"
                          className="block text-xs font-medium text-[#3c4043]"
                        >
                          {t("jobSettingsDatePostedLabel")}
                        </label>
                        <select
                          id="hiringCafeDatePosted"
                          value={parsedHiringCafe.filters.dateFetchedPastNDays}
                          onChange={(e) =>
                            updateFilterField(
                              "dateFetchedPastNDays",
                              e.target.value as DatePostedOption
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-[#dadce0] bg-white px-2.5 py-2 text-xs text-[#202124] focus:border-[#1a73e8] focus:outline-none focus:ring-1 focus:ring-[#1a73e8]"
                        >
                          <option value="">{t("jobSettingsFilterAnytime")}</option>
                          <option value="1">{t("jobSettingsDate24h")}</option>
                          <option value="3">{t("jobSettingsDate3d")}</option>
                          <option value="7">{t("jobSettingsDate7d")}</option>
                          <option value="14">{t("jobSettingsDate14d")}</option>
                          <option value="30">{t("jobSettingsDate30d")}</option>
                        </select>
                      </div>
                    </div>

                    {/* Preserved Custom Filters Notice */}
                    {parsedHiringCafe.hasExtraFilters ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#d2e3fc] bg-[#e8f0fe]/60 px-3 py-2 text-[11px] text-[#1967d2]">
                        <span className="inline-flex items-center gap-1.5">
                          <Info size={13} className="shrink-0" aria-hidden />
                          <span>{t("jobSettingsExtraFiltersActive")}</span>
                        </span>
                        <button
                          type="button"
                          onClick={clearExtraFilters}
                          className="font-medium underline-offset-2 hover:underline"
                        >
                          {t("jobSettingsClearExtraFilters")}
                        </button>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="mt-3 space-y-2">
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
                      className="w-full rounded-lg border border-[#dadce0] bg-white px-3 py-2 text-xs text-[#202124] focus:border-[#1a73e8] focus:outline-none focus:ring-1 focus:ring-[#1a73e8]"
                    />
                    <p className="text-[11px] text-[#5f6368]">
                      {t("jobSettingsUrlHelper")}
                    </p>
                  </div>
                )}

                {/* Preview Link */}
                {settings.hiringCafeUrl.trim().startsWith("http://") ||
                settings.hiringCafeUrl.trim().startsWith("https://") ? (
                  <div className="mt-3 flex justify-end border-t border-[#e8eaed] pt-2.5">
                    <a
                      href={settings.hiringCafeUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1a73e8] transition hover:text-[#1557b0] hover:underline"
                    >
                      <span>{t("jobSettingsPreviewOnHiringCafe")}</span>
                      <ExternalLink size={13} aria-hidden />
                    </a>
                  </div>
                ) : null}
              </div>

              {/* Section 3: Rate Limits */}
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
