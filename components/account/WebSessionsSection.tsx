"use client";

import { Globe, Laptop, LoaderCircle, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { revokeOtherWebSessionsAction, revokeWebSessionAction } from "@/app/actions/account-actions";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { summarizeUserAgent } from "@/lib/auth/user-agent";

export type WebSessionItem = {
  id: string;
  userAgent: string;
  ipAddress: string;
  lastUsedAt: string;
  createdAt: string;
  isCurrent: boolean;
};

type WebSessionsSectionProps = {
  id: string;
  initialSessions: WebSessionItem[];
  formatDate: (iso: string) => string;
  translateError: (code: string) => string;
};

export function WebSessionsSection({ id, initialSessions, formatDate, translateError }: WebSessionsSectionProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const [sessions, setSessions] = useState(initialSessions);
  const [notice, setNotice] = useState<{ error?: boolean; text: string } | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [isRevokingOthers, startRevokeOthers] = useTransition();
  const hasOtherSessions = sessions.some((session) => !session.isCurrent);

  function describe(userAgent: string) {
    const { browser, os } = summarizeUserAgent(userAgent);
    if (browser && os) return t("accountWebSessionDevice").replace("{browser}", browser).replace("{os}", os);
    return browser || os || t("accountWebSessionUnknown");
  }

  async function revoke(sessionId: string) {
    setNotice(null);
    setRevokingId(sessionId);
    try {
      const result = await revokeWebSessionAction(sessionId);
      if (!result.ok) {
        setNotice({ error: true, text: translateError(result.error) });
        return;
      }
      setSessions((current) => current.filter((session) => session.id !== sessionId));
      setNotice({ text: t("accountWebSessionRevoked") });
      router.refresh();
    } finally {
      setRevokingId(null);
    }
  }

  function revokeOthers() {
    setNotice(null);
    startRevokeOthers(async () => {
      const result = await revokeOtherWebSessionsAction();
      if (!result.ok) {
        setNotice({ error: true, text: translateError(result.error) });
        return;
      }
      setSessions((current) => current.filter((session) => session.isCurrent));
      setNotice({ text: t("accountWebSessionOthersRevoked") });
      router.refresh();
    });
  }

  return (
    <section id={id} className="scroll-mt-32 rounded-2xl border border-[#e0e0e0] bg-white p-5 shadow-sm sm:p-6 lg:scroll-mt-24">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Globe size={18} className="mt-0.5 shrink-0 text-[#1a73e8]" />
          <div>
            <h2 className="text-base font-medium text-[#202124]">{t("accountWebSessionsTitle")}</h2>
            <p className="mt-0.5 text-xs text-[#5f6368]">{t("accountWebSessionsDesc")}</p>
          </div>
        </div>

        {hasOtherSessions ? (
          <button
            type="button"
            disabled={isRevokingOthers}
            onClick={revokeOthers}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#dadce0] px-3 text-xs font-medium text-[#c5221f] transition hover:bg-[#fce8e6] disabled:opacity-50"
          >
            {isRevokingOthers ? <LoaderCircle size={13} className="animate-spin" /> : null}
            <span>{t("accountWebSessionsRevokeOthers")}</span>
          </button>
        ) : null}
      </div>

      {notice ? (
        <p
          role="status"
          className={[
            "mt-3 rounded-lg px-3 py-2 text-xs",
            notice.error ? "bg-[#fce8e6] text-[#c5221f]" : "bg-[#e6f4ea] text-[#137333]"
          ].join(" ")}
        >
          {notice.text}
        </p>
      ) : null}

      <ul className="mt-4 divide-y divide-[#e8eaed] rounded-xl border border-[#e8eaed]">
        {sessions.map((session) => {
          const { isMobile } = summarizeUserAgent(session.userAgent);
          const isBusy = revokingId === session.id || isRevokingOthers;

          return (
            <li key={session.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 items-start gap-3">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#e8f0fe] text-[#1a73e8]">
                  {isMobile ? <Smartphone size={16} /> : <Laptop size={16} />}
                </span>
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-[#202124]">
                    <span className="truncate" title={session.userAgent || undefined}>
                      {describe(session.userAgent)}
                    </span>
                    {session.isCurrent ? (
                      <span className="rounded-full bg-[#e6f4ea] px-2 py-0.5 text-[11px] font-medium text-[#137333]">
                        {t("accountWebSessionCurrent")}
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[#5f6368]">
                    {session.ipAddress ? <span>IP: {session.ipAddress}</span> : null}
                    <span>
                      {t("accountSessionLastUsed")}: {formatDate(session.lastUsedAt)}
                    </span>
                    <span>
                      {t("accountWebSessionSignedIn")}: {formatDate(session.createdAt)}
                    </span>
                  </p>
                </div>
              </div>

              {!session.isCurrent ? (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => revoke(session.id)}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#dadce0] px-3 text-xs font-medium text-[#c5221f] transition hover:bg-[#fce8e6] disabled:opacity-50"
                >
                  {revokingId === session.id ? <LoaderCircle size={13} className="animate-spin" /> : null}
                  <span>{t("accountWebSessionRevoke")}</span>
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
