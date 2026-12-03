"use client";

import { Suspense, useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import type { Session } from "next-auth";
import { Header } from "@/components/layout/Header";
import { LanguageProvider } from "@/components/providers/LanguageProvider";
import { ThemeProvider, type ThemePreference } from "@/components/providers/ThemeProvider";
import { Sidebar } from "@/components/layout/Sidebar";
import { ConfirmDialogProvider } from "@/components/ui/ConfirmDialog";
import type { LanguageCode, TranslationDictionary } from "@/lib/i18n";
import type { LabelWithNoteCount } from "@/types/note";

type AppShellProps = {
  labels: LabelWithNoteCount[];
  initialLanguage: LanguageCode;
  initialTranslations: TranslationDictionary;
  initialSidebarCollapsed: boolean;
  initialTheme: ThemePreference;
  user: Session["user"] | null;
  children: React.ReactNode;
};

const sidebarPreferenceKey = "keep-notes-sidebar-collapsed";
const sidebarPreferenceEvent = "keep-notes-sidebar-preference";
const sidebarPreferenceCookie = `${sidebarPreferenceKey}=`;

function getSidebarPreferenceSnapshot() {
  return window.localStorage.getItem(sidebarPreferenceKey) === "true";
}

function setSidebarPreference(value: boolean) {
  const serializedValue = String(value);

  window.localStorage.setItem(sidebarPreferenceKey, serializedValue);
  document.cookie = `${sidebarPreferenceCookie}${serializedValue}; path=/; max-age=31536000; samesite=lax`;
  document.documentElement.dataset.keepSidebarCollapsed = serializedValue;
  window.dispatchEvent(new Event(sidebarPreferenceEvent));
}

function subscribeToSidebarPreference(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(sidebarPreferenceEvent, onChange);

  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(sidebarPreferenceEvent, onChange);
  };
}

export function AppShell({
  labels,
  initialLanguage,
  initialTranslations,
  initialSidebarCollapsed,
  initialTheme,
  user,
  children
}: AppShellProps) {
  const pathname = usePathname();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const isDesktopSidebarCollapsed = useSyncExternalStore(
    subscribeToSidebarPreference,
    getSidebarPreferenceSnapshot,
    () => initialSidebarCollapsed
  );

  const closeMobileSidebar = useCallback(() => setIsMobileSidebarOpen(false), []);
  useEffect(() => {
    if (!isMobileSidebarOpen) return;
    const desktop = window.matchMedia("(min-width: 768px)");
    const closeOnResize = () => {
      if (desktop.matches) closeMobileSidebar();
    };
    desktop.addEventListener("change", closeOnResize);
    return () => desktop.removeEventListener("change", closeOnResize);
  }, [closeMobileSidebar, isMobileSidebarOpen]);

  function handleMenuClick() {
    if (window.matchMedia("(min-width: 768px)").matches) {
      setSidebarPreference(!isDesktopSidebarCollapsed);
      return;
    }
    setIsMobileSidebarOpen((value) => !value);
  }

  const isPublicPage = pathname === "/pricing" || pathname.startsWith("/docs") || pathname.startsWith("/s/");

  return (
    <ThemeProvider initialTheme={initialTheme}>
      <LanguageProvider initialLanguage={initialLanguage} initialTranslations={initialTranslations}>
        <ConfirmDialogProvider>
          {!user || pathname.startsWith("/auth") || isPublicPage ? (
            <div className="min-h-screen bg-[#f8fafd]">{children}</div>
          ) : (
            <div className="keep-panel keep-panel-surface min-h-screen bg-white">
              <Suspense
                fallback={
                  <div className="sticky top-0 z-40 h-16 border-b border-[#e0e0e0] bg-white" />
                }
              >
                <Header onMenuClick={handleMenuClick} mobileMenuOpen={isMobileSidebarOpen} user={user} />
              </Suspense>
              <div className="flex">
                {isMobileSidebarOpen ? (
                  <div
                    aria-hidden="true"
                    className="fixed inset-0 z-[45] animate-fade-in bg-black/40 md:hidden"
                    onClick={closeMobileSidebar}
                  />
                ) : null}
                <Sidebar
                  labels={labels}
                  isMobileOpen={isMobileSidebarOpen}
                  isDesktopCollapsed={isDesktopSidebarCollapsed}
                  onNavigate={closeMobileSidebar}
                />
                <main
                  key={pathname}
                  inert={isMobileSidebarOpen}
                  className={[
                    "keep-main min-w-0 flex-1 px-4 py-6 transition-[margin] duration-200 ease-out md:px-8",
                    isDesktopSidebarCollapsed ? "md:ml-20" : "md:ml-72",
                    "animate-page-in"
                  ].join(" ")}
                >
                  {children}
                </main>
              </div>
            </div>
          )}
        </ConfirmDialogProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
