"use client";

import { clsx } from "clsx";
import type { LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";

export type AccountSettingsNavItem = {
  id: string;
  label: string;
  icon: LucideIcon;
  tone?: "danger";
};

export function AccountSettingsNav({ items, label }: { items: AccountSettingsNavItem[]; label: string }) {
  const [activeId, setActiveId] = useState(items[0]?.id ?? "");
  const sectionIds = items.map((item) => item.id).join(",");

  useEffect(() => {
    const sections = sectionIds
      .split(",")
      .map((id) => document.getElementById(id))
      .filter((section): section is HTMLElement => Boolean(section));

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-96px 0px -55% 0px" }
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [sectionIds]);

  function scrollToSection(id: string) {
    setActiveId(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", `#${id}`);
  }

  return (
    <nav
      aria-label={label}
      className="sticky top-16 z-10 -mx-4 mb-6 border-b border-[#e0e0e0] bg-white/95 px-4 py-2 backdrop-blur md:-mx-8 md:px-8 lg:top-24 lg:mx-0 lg:mb-0 lg:self-start lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none"
    >
      <ul className="flex gap-1 overflow-x-auto [scrollbar-width:none] lg:flex-col lg:overflow-visible">
        {items.map(({ id, label: itemLabel, icon: Icon, tone }) => {
          const isActive = activeId === id;
          return (
            <li key={id} className="shrink-0">
              <a
                href={`#${id}`}
                aria-current={isActive ? "true" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  scrollToSection(id);
                }}
                className={clsx(
                  "flex items-center gap-2.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm transition lg:rounded-r-full lg:rounded-l-none lg:py-2.5 lg:pl-4",
                  isActive
                    ? tone === "danger"
                      ? "bg-[#fce8e6] font-medium text-[#c5221f]"
                      : "bg-[#feefc3] font-medium text-[#202124]"
                    : tone === "danger"
                      ? "text-[#c5221f] hover:bg-[#fce8e6]/60"
                      : "text-[#3c4043] hover:bg-[#f1f3f4]"
                )}
              >
                <Icon size={18} className="shrink-0" aria-hidden />
                <span>{itemLabel}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
