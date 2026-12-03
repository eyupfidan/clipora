"use client";

import {
  AlertTriangle,
  ArrowLeft,
  HardDrive,
  Camera,
  CheckCircle2,
  Chrome,
  Globe,
  KeyRound,
  Laptop,
  LoaderCircle,
  ShieldCheck,
  Smartphone,
  Trash2,
  Unlink,
  UserCircle
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn, signOut } from "next-auth/react";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  changePasswordAction,
  deleteAccountAction,
  disconnectGoogleAccountAction,
  revokeAllMobileSessionsAction,
  revokeMobileSessionAction,
  updateProfileAction
} from "@/app/actions/account-actions";
import { AccountSettingsNav } from "@/components/account/AccountSettingsNav";
import { StorageUsageSection } from "@/components/account/StorageUsageSection";
import { WebSessionsSection, type WebSessionItem } from "@/components/account/WebSessionsSection";
import { useLanguage } from "@/components/providers/LanguageProvider";
import type { StorageUsage } from "@/lib/storage/usage";
import type { TranslationKey } from "@/lib/i18n";

export type ActiveMobileSessionItem = {
  id: string;
  deviceName: string;
  userAgent: string;
  lastUsedAt: string;
  createdAt: string;
  expiresAt: string;
};

type AccountSettingsViewProps = {
  initialName: string;
  email: string;
  initialImage: string | null;
  hasPassword: boolean;
  initialGoogleConnected: boolean;
  isGoogleConfigured: boolean;
  initialSessions: ActiveMobileSessionItem[];
  storageUsage: StorageUsage;
  initialWebSessions: WebSessionItem[];
};

const ERROR_KEY_MAP: Record<string, TranslationKey> = {
  NAME_REQUIRED: "accountErrNameRequired",
  INVALID_IMAGE_TYPE: "accountErrInvalidImageType",
  IMAGE_TOO_LARGE: "accountErrImageTooLarge",
  PASSWORD_TOO_SHORT: "accountErrPasswordShort",
  PASSWORD_MISMATCH: "accountErrPasswordMismatch",
  CURRENT_PASSWORD_REQUIRED: "accountErrCurrentPasswordRequired",
  INVALID_CURRENT_PASSWORD: "accountErrInvalidCurrentPassword",
  EMAIL_CONFIRMATION_MISMATCH: "accountErrEmailMismatch",
  SET_PASSWORD_FIRST: "accountGoogleDisconnectNeedsPassword"
};

export function AccountSettingsView({
  initialName,
  email,
  initialImage,
  hasPassword: initialHasPassword,
  initialGoogleConnected,
  isGoogleConfigured,
  initialSessions,
  storageUsage,
  initialWebSessions
}: AccountSettingsViewProps) {
  const { t, language } = useLanguage();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Profile state
  const [name, setName] = useState(initialName);
  const [savedImage, setSavedImage] = useState<string | null>(initialImage);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [profileNotice, setProfileNotice] = useState<{ error?: boolean; text: string } | null>(null);
  const [isSavingProfile, startProfileTransition] = useTransition();

  // Password state
  const [hasPassword, setHasPassword] = useState(initialHasPassword);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordNotice, setPasswordNotice] = useState<{ error?: boolean; text: string } | null>(null);
  const [isSavingPassword, startPasswordTransition] = useTransition();

  // Google OAuth state
  const [isGoogleConnected, setIsGoogleConnected] = useState(initialGoogleConnected);
  const [googleNotice, setGoogleNotice] = useState<{ error?: boolean; text: string } | null>(null);
  const [isUpdatingGoogle, startGoogleTransition] = useTransition();

  // Active API Sessions state
  const [sessions, setSessions] = useState<ActiveMobileSessionItem[]>(initialSessions);
  const [sessionNotice, setSessionNotice] = useState<{ error?: boolean; text: string } | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [isRevokingAll, startRevokeAllTransition] = useTransition();

  // Delete account state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmEmail, setDeleteConfirmEmail] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, startDeleteTransition] = useTransition();

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function translateError(code: string): string {
    const key = ERROR_KEY_MAP[code];
    return key ? t(key) : t("accountErrGeneric");
  }

  function handleAvatarPick(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setRemoveAvatar(false);
    setProfileNotice(null);
  }

  function handleAvatarRemove() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setRemoveAvatar(true);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setProfileNotice(null);
  }

  function handleProfileSubmit(event: React.FormEvent) {
    event.preventDefault();
    setProfileNotice(null);

    const formData = new FormData();
    formData.set("name", name);
    if (selectedFile) {
      formData.set("avatar", selectedFile);
    } else if (removeAvatar) {
      formData.set("removeAvatar", "true");
    }

    startProfileTransition(async () => {
      const result = await updateProfileAction(formData);
      if (!result.ok) {
        setProfileNotice({ error: true, text: translateError(result.error) });
        return;
      }

      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setSelectedFile(null);
      setRemoveAvatar(false);
      setName(result.name);
      setSavedImage(result.image);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setProfileNotice({ text: t("accountProfileSaved") });
      router.refresh();
    });
  }

  function handlePasswordSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPasswordNotice(null);

    startPasswordTransition(async () => {
      const result = await changePasswordAction({
        currentPassword: hasPassword ? currentPassword : undefined,
        newPassword,
        confirmPassword
      });

      if (!result.ok) {
        setPasswordNotice({ error: true, text: translateError(result.error) });
        return;
      }

      setHasPassword(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordNotice({ text: t("accountPasswordSaved") });
      router.refresh();
    });
  }

  function handleDisconnectGoogle() {
    setGoogleNotice(null);

    startGoogleTransition(async () => {
      const result = await disconnectGoogleAccountAction();
      if (!result.ok) {
        setGoogleNotice({ error: true, text: translateError(result.error) });
        return;
      }

      setIsGoogleConnected(false);
      setGoogleNotice({ text: t("accountGoogleDisconnected") });
      router.refresh();
    });
  }

  async function handleRevokeSession(sessionId: string) {
    setSessionNotice(null);
    setRevokingId(sessionId);
    try {
      const result = await revokeMobileSessionAction(sessionId);
      if (!result.ok) {
        setSessionNotice({ error: true, text: translateError(result.error) });
        return;
      }
      setSessions((prev) => prev.filter((item) => item.id !== sessionId));
      setSessionNotice({ text: t("accountSessionRevoked") });
      router.refresh();
    } finally {
      setRevokingId(null);
    }
  }

  function handleRevokeAllSessions() {
    setSessionNotice(null);
    startRevokeAllTransition(async () => {
      const result = await revokeAllMobileSessionsAction();
      if (!result.ok) {
        setSessionNotice({ error: true, text: translateError(result.error) });
        return;
      }
      setSessions([]);
      setSessionNotice({ text: t("accountSessionAllRevoked") });
      router.refresh();
    });
  }

  function formatSessionDate(iso: string) {
    return new Date(iso).toLocaleString(language, {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function handleDeleteAccount(event: React.FormEvent) {
    event.preventDefault();
    setDeleteError("");

    startDeleteTransition(async () => {
      const result = await deleteAccountAction({
        currentPassword: hasPassword ? deletePassword : undefined,
        confirmEmail: !hasPassword ? deleteConfirmEmail : undefined
      });

      if (!result.ok) {
        setDeleteError(translateError(result.error));
        return;
      }

      await signOut({ callbackUrl: "/auth/login" });
    });
  }

  const displayedAvatar = removeAvatar ? null : previewUrl ?? savedImage;

  const navItems = [
    { id: "profile", label: t("accountProfileTitle"), icon: UserCircle },
    { id: "password", label: t("accountPasswordTitle"), icon: KeyRound },
    { id: "google", label: t("accountGoogleTitle"), icon: Chrome },
    { id: "web-sessions", label: t("accountWebSessionsTitle"), icon: Globe },
    { id: "sessions", label: t("accountSessionsTitle"), icon: Smartphone },
    { id: "storage", label: t("accountStorageTitle"), icon: HardDrive },
    { id: "danger", label: t("accountDangerTitle"), icon: AlertTriangle, tone: "danger" as const }
  ];

  return (
    <div className="mx-auto max-w-5xl pb-10">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Link
          href="/"
          aria-label={t("back")}
          className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e0e0e0] bg-white text-[#5f6368] transition hover:bg-[#f1f3f4]"
        >
          <ArrowLeft size={18} />
        </Link>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#e8f0fe] text-[#1a73e8]">
              <ShieldCheck size={19} />
            </span>
            <h1 className="text-xl font-medium text-[#202124]">
              {t("accountSettingsTitle")}
            </h1>
          </div>
          <p className="mt-1 text-sm text-[#5f6368]">
            {t("accountSettingsSubtitle")}
          </p>
        </div>
      </div>

      <div className="mt-6 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8">
      <AccountSettingsNav items={navItems} label={t("accountSettingsTitle")} />
      <div className="min-w-0 max-w-2xl space-y-6">
      {/* Section 1: Profile */}
      <section id="profile" className="scroll-mt-32 lg:scroll-mt-24 rounded-2xl border border-[#e0e0e0] bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-base font-medium text-[#202124]">{t("accountProfileTitle")}</h2>
        <p className="mt-0.5 text-xs text-[#5f6368]">{t("accountProfileDesc")}</p>

        <form onSubmit={handleProfileSubmit} className="mt-5 space-y-5">
          {/* Avatar row */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-[#dadce0] bg-[#f1f3f4]">
              {displayedAvatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={displayedAvatar}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="grid h-full w-full place-items-center text-[#5f6368]">
                  <UserCircle size={36} />
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  onChange={handleAvatarPick}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#dadce0] bg-white px-3.5 text-xs font-medium text-[#3c4043] transition hover:bg-[#f1f3f4]"
                >
                  <Camera size={14} aria-hidden />
                  <span>{t("accountAvatarUpload")}</span>
                </button>
                {displayedAvatar ? (
                  <button
                    type="button"
                    onClick={handleAvatarRemove}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#dadce0] bg-white px-3.5 text-xs font-medium text-[#c5221f] transition hover:bg-[#fce8e6]"
                  >
                    <Trash2 size={14} aria-hidden />
                    <span>{t("accountAvatarRemove")}</span>
                  </button>
                ) : null}
              </div>
              <p className="text-[11px] text-[#5f6368]">{t("accountAvatarHint")}</p>
            </div>
          </div>

          {/* Name & Email */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="accountName"
                className="block text-xs font-medium text-[#3c4043]"
              >
                {t("accountNameLabel")}
              </label>
              <input
                id="accountName"
                type="text"
                maxLength={80}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#dadce0] bg-white px-3 py-2 text-sm text-[#202124] focus:border-[#1a73e8] focus:outline-none focus:ring-1 focus:ring-[#1a73e8]"
              />
            </div>

            <div>
              <label
                htmlFor="accountEmail"
                className="block text-xs font-medium text-[#3c4043]"
              >
                {t("accountEmailLabel")}
              </label>
              <input
                id="accountEmail"
                type="email"
                value={email}
                readOnly
                disabled
                className="mt-1 w-full cursor-not-allowed rounded-lg border border-[#e0e0e0] bg-[#f8fafd] px-3 py-2 text-sm text-[#5f6368]"
              />
            </div>
          </div>

          {profileNotice ? (
            <p
              role="status"
              className={[
                "rounded-lg px-3 py-2 text-xs",
                profileNotice.error
                  ? "bg-[#fce8e6] text-[#c5221f]"
                  : "bg-[#e6f4ea] text-[#137333]"
              ].join(" ")}
            >
              {profileNotice.text}
            </p>
          ) : null}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSavingProfile}
              className="inline-flex h-9 items-center gap-2 rounded-full bg-[#1a73e8] px-5 text-sm font-medium text-white transition hover:bg-[#1557b0] disabled:opacity-60"
            >
              {isSavingProfile ? <LoaderCircle size={15} className="animate-spin" /> : null}
              <span>{isSavingProfile ? t("saving") : t("accountSaveProfile")}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Section 2: Password */}
      <section id="password" className="scroll-mt-32 lg:scroll-mt-24 rounded-2xl border border-[#e0e0e0] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2">
          <KeyRound size={17} className="text-[#1a73e8]" />
          <h2 className="text-base font-medium text-[#202124]">{t("accountPasswordTitle")}</h2>
        </div>
        <p className="mt-0.5 text-xs text-[#5f6368]">{t("accountPasswordDesc")}</p>

        {!hasPassword ? (
          <p className="mt-3 rounded-xl border border-[#d2e3fc] bg-[#e8f0fe] px-3.5 py-2.5 text-xs text-[#1967d2]">
            {t("accountPasswordOAuthOnlyNote")}
          </p>
        ) : null}

        <form onSubmit={handlePasswordSubmit} className="mt-4 space-y-3.5">
          {hasPassword ? (
            <div>
              <label
                htmlFor="accountCurrentPassword"
                className="block text-xs font-medium text-[#3c4043]"
              >
                {t("accountCurrentPasswordLabel")}
              </label>
              <input
                id="accountCurrentPassword"
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#dadce0] bg-white px-3 py-2 text-sm text-[#202124] focus:border-[#1a73e8] focus:outline-none focus:ring-1 focus:ring-[#1a73e8]"
              />
            </div>
          ) : null}

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="accountNewPassword"
                className="block text-xs font-medium text-[#3c4043]"
              >
                {t("accountNewPasswordLabel")}
              </label>
              <input
                id="accountNewPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#dadce0] bg-white px-3 py-2 text-sm text-[#202124] focus:border-[#1a73e8] focus:outline-none focus:ring-1 focus:ring-[#1a73e8]"
              />
            </div>

            <div>
              <label
                htmlFor="accountConfirmPassword"
                className="block text-xs font-medium text-[#3c4043]"
              >
                {t("accountConfirmPasswordLabel")}
              </label>
              <input
                id="accountConfirmPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#dadce0] bg-white px-3 py-2 text-sm text-[#202124] focus:border-[#1a73e8] focus:outline-none focus:ring-1 focus:ring-[#1a73e8]"
              />
            </div>
          </div>

          {passwordNotice ? (
            <p
              role="status"
              className={[
                "rounded-lg px-3 py-2 text-xs",
                passwordNotice.error
                  ? "bg-[#fce8e6] text-[#c5221f]"
                  : "bg-[#e6f4ea] text-[#137333]"
              ].join(" ")}
            >
              {passwordNotice.text}
            </p>
          ) : null}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSavingPassword}
              className="inline-flex h-9 items-center gap-2 rounded-full bg-[#1a73e8] px-5 text-sm font-medium text-white transition hover:bg-[#1557b0] disabled:opacity-60"
            >
              {isSavingPassword ? <LoaderCircle size={15} className="animate-spin" /> : null}
              <span>{hasPassword ? t("accountUpdatePassword") : t("accountSetPassword")}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Section 3: Google OAuth */}
      <section id="google" className="scroll-mt-32 lg:scroll-mt-24 rounded-2xl border border-[#e0e0e0] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Chrome size={18} className="mt-0.5 shrink-0 text-[#1a73e8]" />
            <div>
              <h2 className="text-base font-medium text-[#202124]">{t("accountGoogleTitle")}</h2>
              <p className="mt-0.5 text-xs text-[#5f6368]">{t("accountGoogleDesc")}</p>
            </div>
          </div>

          <span
            className={[
              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
              isGoogleConnected
                ? "bg-[#e6f4ea] text-[#137333]"
                : "bg-[#f1f3f4] text-[#5f6368]"
            ].join(" ")}
          >
            {isGoogleConnected ? <CheckCircle2 size={13} aria-hidden /> : null}
            <span>
              {isGoogleConnected
                ? t("accountGoogleConnected")
                : t("accountGoogleNotConnected")}
            </span>
          </span>
        </div>

        {isGoogleConnected && !hasPassword ? (
          <p className="mt-3 rounded-lg bg-[#fef7e0] px-3 py-2 text-xs text-[#b06000]">
            {t("accountGoogleDisconnectNeedsPassword")}
          </p>
        ) : null}

        {!isGoogleConnected && !isGoogleConfigured ? (
          <p className="mt-3 text-xs text-[#5f6368]">{t("accountGoogleNotConfigured")}</p>
        ) : null}

        {googleNotice ? (
          <p
            role="status"
            className={[
              "mt-3 rounded-lg px-3 py-2 text-xs",
              googleNotice.error
                ? "bg-[#fce8e6] text-[#c5221f]"
                : "bg-[#e6f4ea] text-[#137333]"
            ].join(" ")}
          >
            {googleNotice.text}
          </p>
        ) : null}

        <div className="mt-4 flex justify-end">
          {isGoogleConnected ? (
            <button
              type="button"
              disabled={isUpdatingGoogle || !hasPassword}
              onClick={handleDisconnectGoogle}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#dadce0] px-4 text-xs font-medium text-[#c5221f] transition hover:bg-[#fce8e6] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isUpdatingGoogle ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <Unlink size={14} aria-hidden />
              )}
              <span>{t("accountGoogleDisconnect")}</span>
            </button>
          ) : isGoogleConfigured ? (
            <button
              type="button"
              onClick={() => signIn("google", { callbackUrl: "/settings/account" })}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-[#dadce0] bg-white px-4 text-xs font-medium text-[#3c4043] transition hover:bg-[#f1f3f4]"
            >
              <Chrome size={15} aria-hidden />
              <span>{t("accountGoogleConnect")}</span>
            </button>
          ) : null}
        </div>
      </section>

      <WebSessionsSection
        id="web-sessions"
        initialSessions={initialWebSessions}
        formatDate={formatSessionDate}
        translateError={translateError}
      />

      {/* Section 4: Active API Sessions */}
      <section id="sessions" className="scroll-mt-32 lg:scroll-mt-24 rounded-2xl border border-[#e0e0e0] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Smartphone size={18} className="mt-0.5 shrink-0 text-[#1a73e8]" />
            <div>
              <h2 className="text-base font-medium text-[#202124]">{t("accountSessionsTitle")}</h2>
              <p className="mt-0.5 text-xs text-[#5f6368]">{t("accountSessionsDesc")}</p>
            </div>
          </div>

          {sessions.length > 0 ? (
            <button
              type="button"
              disabled={isRevokingAll}
              onClick={handleRevokeAllSessions}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#dadce0] px-3 text-xs font-medium text-[#c5221f] transition hover:bg-[#fce8e6] disabled:opacity-50"
            >
              {isRevokingAll ? <LoaderCircle size={13} className="animate-spin" /> : null}
              <span>{t("accountSessionRevokeAll")}</span>
            </button>
          ) : null}
        </div>

        {sessionNotice ? (
          <p
            role="status"
            className={[
              "mt-3 rounded-lg px-3 py-2 text-xs",
              sessionNotice.error
                ? "bg-[#fce8e6] text-[#c5221f]"
                : "bg-[#e6f4ea] text-[#137333]"
            ].join(" ")}
          >
            {sessionNotice.text}
          </p>
        ) : null}

        {sessions.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-[#dadce0] bg-[#f8fafd] px-4 py-5 text-center text-xs text-[#5f6368]">
            {t("accountSessionsEmpty")}
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[#e8eaed] rounded-xl border border-[#e8eaed]">
            {sessions.map((item) => {
              const isMobile = /iphone|ipad|ios|android/i.test(
                `${item.deviceName} ${item.userAgent}`
              );
              const label = item.deviceName || t("accountSessionUnknownDevice");
              const isBusy = revokingId === item.id || isRevokingAll;

              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#e8f0fe] text-[#1a73e8]">
                      {isMobile ? <Smartphone size={16} /> : <Laptop size={16} />}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#202124]">{label}</p>
                      {item.userAgent ? (
                        <p className="truncate text-[11px] text-[#5f6368]" title={item.userAgent}>
                          {item.userAgent}
                        </p>
                      ) : null}
                      <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[#5f6368]">
                        <span>
                          {t("accountSessionLastUsed")}: {formatSessionDate(item.lastUsedAt)}
                        </span>
                        <span>
                          {t("accountSessionCreated")}: {formatSessionDate(item.createdAt)}
                        </span>
                        <span>
                          {t("accountSessionExpires")}: {formatSessionDate(item.expiresAt)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleRevokeSession(item.id)}
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#dadce0] px-3 text-xs font-medium text-[#c5221f] transition hover:bg-[#fce8e6] disabled:opacity-50"
                  >
                    {revokingId === item.id ? (
                      <LoaderCircle size={13} className="animate-spin" />
                    ) : null}
                    <span>{t("accountSessionRevoke")}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <StorageUsageSection id="storage" usage={storageUsage} />

      {/* Section 5: Danger Zone */}
      <section id="danger" className="scroll-mt-32 lg:scroll-mt-24 rounded-2xl border border-[#f1c7c3] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-2.5">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-[#c5221f]" />
          <div>
            <h2 className="text-base font-medium text-[#c5221f]">{t("accountDangerTitle")}</h2>
            <p className="mt-1 text-xs leading-5 text-[#5f6368]">{t("accountDangerDesc")}</p>
          </div>
        </div>

        {!showDeleteConfirm ? (
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setShowDeleteConfirm(true);
                setDeleteError("");
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#f1c7c3] bg-[#fce8e6] px-4 text-xs font-medium text-[#c5221f] transition hover:bg-[#fad2cf]"
            >
              <Trash2 size={14} aria-hidden />
              <span>{t("accountDeleteButton")}</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleDeleteAccount} className="mt-4 space-y-3 rounded-xl border border-[#f1c7c3] bg-[#fce8e6]/40 p-4">
            <p className="text-xs font-medium text-[#c5221f]">
              {hasPassword
                ? t("accountDeleteConfirmPrompt")
                : t("accountDeleteConfirmEmailPrompt").replace("{email}", email)}
            </p>

            {hasPassword ? (
              <input
                type="password"
                autoComplete="current-password"
                required
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder={t("accountCurrentPasswordLabel")}
                className="w-full rounded-lg border border-[#f1c7c3] bg-white px-3 py-2 text-sm text-[#202124] focus:border-[#c5221f] focus:outline-none focus:ring-1 focus:ring-[#c5221f]"
              />
            ) : (
              <input
                type="email"
                required
                value={deleteConfirmEmail}
                onChange={(e) => setDeleteConfirmEmail(e.target.value)}
                placeholder={email}
                className="w-full rounded-lg border border-[#f1c7c3] bg-white px-3 py-2 text-sm text-[#202124] focus:border-[#c5221f] focus:outline-none focus:ring-1 focus:ring-[#c5221f]"
              />
            )}

            {deleteError ? (
              <p role="alert" className="text-xs font-medium text-[#c5221f]">
                {deleteError}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setDeletePassword("");
                  setDeleteConfirmEmail("");
                  setDeleteError("");
                }}
                className="inline-flex h-9 items-center rounded-full px-4 text-xs font-medium text-[#5f6368] transition hover:bg-[#f1f3f4]"
              >
                {t("cancel")}
              </button>
              <button
                type="submit"
                disabled={isDeleting}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#c5221f] px-4 text-xs font-medium text-white transition hover:bg-[#a51d1a] disabled:opacity-60"
              >
                {isDeleting ? <LoaderCircle size={14} className="animate-spin" /> : <Trash2 size={14} />}
                <span>{t("accountDeleteConfirmAction")}</span>
              </button>
            </div>
          </form>
        )}
      </section>
      </div>
      </div>
    </div>
  );
}
