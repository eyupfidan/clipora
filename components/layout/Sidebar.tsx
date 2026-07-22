"use client";

import {
  Archive,
  BookOpenText,
  FileText,
  GraduationCap,
  HeartPulse,
  Lightbulb,
  Palette,
  Plane,
  Quote,
  Ruler,
  Tag,
  Trash2,
  Trophy
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { clsx } from "clsx";
import { deleteLabel } from "@/app/actions/note-actions";
import { useLanguage } from "@/components/providers/LanguageProvider";
import type { TranslationKey } from "@/lib/i18n";
import type { LabelWithNoteCount } from "@/types/note";

type SidebarProps = {
  labels: LabelWithNoteCount[];
  isMobileOpen: boolean;
  isDesktopCollapsed: boolean;
  onNavigate: () => void;
};

const navItems: Array<{ href: string; labelKey: TranslationKey; icon: LucideIcon }> = [
  { href: "/", labelKey: "notes", icon: Lightbulb },
  { href: "/journal", labelKey: "journal", icon: BookOpenText },
  { href: "/archive", labelKey: "archive", icon: Archive },
  { href: "/trash", labelKey: "trash", icon: Trash2 }
];

const labelIconConfig: Record<string, { icon: LucideIcon; className: string }> = {
  "heart-pulse": { icon: HeartPulse, className: "bg-[#fce8e6] text-[#d9305f]" },
  ruler: { icon: Ruler, className: "bg-[#e6f4ea] text-[#18866b]" },
  "graduation-cap": { icon: GraduationCap, className: "bg-[#f3e8fd] text-[#7e57c2]" },
  trophy: { icon: Trophy, className: "bg-[#fff0e5] text-[#e8710a]" },
  plane: { icon: Plane, className: "bg-[#e8f0fe] text-[#1a73e8]" },
  palette: { icon: Palette, className: "bg-[#fce8f3] text-[#c2185b]" },
  quote: { icon: Quote, className: "bg-[#fff8e1] text-[#d39b00]" },
  "file-text": { icon: FileText, className: "bg-[#edf3f8] text-[#55758d]" }
};

export function Sidebar({ labels, isMobileOpen, isDesktopCollapsed, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const { t } = useLanguage();

  function handleDeleteLabel(id: string, name: string, href: string) {
    if (!window.confirm(t("deleteLabelConfirm").replace("{name}", name))) return;

    startTransition(async () => {
      const result = await deleteLabel(id);
      if (!result.ok) return;

      if (pathname === href) {
        router.push("/");
      } else {
        router.refresh();
      }
    });
  }

  return (
    <aside
      className={clsx(
        "keep-sidebar fixed bottom-0 left-0 top-16 z-30 w-72 border-r border-[#e0e0e0] bg-white py-2 transition-[transform,width,border-color] duration-200 ease-out md:translate-x-0",
        isMobileOpen ? "translate-x-0" : "-translate-x-full",
        isDesktopCollapsed && "md:w-20 md:border-transparent"
      )}
    >
      <nav
        className={clsx(
          "keep-sidebar-nav space-y-1",
          isDesktopCollapsed ? "md:px-3" : "pr-3"
        )}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.href === "/journal" ? pathname.startsWith("/journal") : pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              title={t(item.labelKey)}
              className={clsx(
                "keep-sidebar-link flex h-12 items-center gap-5 rounded-r-full px-6 text-sm font-medium transition",
                isDesktopCollapsed && "md:justify-center md:gap-0 md:rounded-full md:px-0",
                active ? "bg-[#feefc3] text-[#202124]" : "text-[#3c4043] hover:bg-[#f1f3f4]"
              )}
            >
              <Icon size={20} />
              <span className={clsx("keep-sidebar-label", isDesktopCollapsed && "md:hidden")}>
                {t(item.labelKey)}
              </span>
            </Link>
          );
        })}
      </nav>
      <div
        className={clsx(
          "keep-sidebar-section mt-6 px-6 text-xs font-semibold uppercase tracking-wide text-[#5f6368]",
          isDesktopCollapsed && "md:hidden"
        )}
      >
        {t("labels")}
      </div>
      <nav
        className={clsx(
          "keep-sidebar-nav mt-2 space-y-1",
          isDesktopCollapsed ? "md:px-3" : "pr-3"
        )}
      >
        {labels.length === 0 ? (
          <div
            className={clsx(
              "keep-sidebar-section px-6 py-3 text-sm text-[#5f6368]",
              isDesktopCollapsed && "md:hidden"
            )}
          >
            {t("noLabels")}
          </div>
        ) : (
          labels.map((label) => {
            const href = `/labels/${encodeURIComponent(label.name)}`;
            const active = pathname === href;
            const iconConfig = label.icon ? labelIconConfig[label.icon] : undefined;
            const LabelIcon = iconConfig?.icon ?? Tag;
            return (
              <div
                key={label.id}
                className={clsx(
                  "keep-sidebar-link group/label flex h-12 items-center rounded-r-full text-sm font-medium transition",
                  isDesktopCollapsed && "md:justify-center md:rounded-full",
                  active ? "bg-[#feefc3] text-[#202124]" : "text-[#3c4043] hover:bg-[#f1f3f4]"
                )}
              >
                <Link
                  href={href}
                  onClick={onNavigate}
                  title={label.name}
                  className={clsx(
                    "flex h-full min-w-0 flex-1 items-center gap-5 pl-6",
                    isDesktopCollapsed && "md:flex-none md:justify-center md:gap-0 md:pl-0"
                  )}
                >
                  <span
                    className={clsx(
                      "grid h-9 w-9 shrink-0 place-items-center rounded-full",
                      iconConfig?.className
                    )}
                  >
                    <LabelIcon size={20} />
                  </span>
                  <span
                    className={clsx(
                      "keep-sidebar-label truncate",
                      isDesktopCollapsed && "md:hidden"
                    )}
                  >
                    {label.name} ({label.noteCount})
                  </span>
                </Link>
                <button
                  type="button"
                  aria-label={`${t("deleteLabel")}: ${label.name}`}
                  title={t("deleteLabel")}
                  disabled={isPending}
                  className={clsx(
                    "mr-2 grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#5f6368] opacity-100 transition hover:bg-black/10 hover:text-[#d93025] disabled:opacity-40 md:opacity-0 md:group-hover/label:opacity-100 md:focus-visible:opacity-100",
                    isDesktopCollapsed && "md:hidden"
                  )}
                  onClick={() => handleDeleteLabel(label.id, label.name, href)}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            );
          })
        )}
      </nav>
    </aside>
  );
}
