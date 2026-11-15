"use client";

import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Archive,
  BookOpenText,
  Briefcase,
  FileText,
  GraduationCap,
  GripVertical,
  HeartPulse,
  Lightbulb,
  Palette,
  Plane,
  Quote,
  Ruler,
  Tag,
  Trash2,
  Trophy,
  X
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { keepFocusInside } from "@/components/ui/overlay-focus";
import { clsx } from "clsx";
import { deleteLabel, reorderLabels } from "@/app/actions/note-actions";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { useConfirmDialog } from "@/components/ui/ConfirmDialog";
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
  { href: "/trash", labelKey: "trash", icon: Trash2 },
  { href: "/work", labelKey: "work", icon: Briefcase }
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

type SortableLabelProps = {
  label: LabelWithNoteCount;
  active: boolean;
  isDesktopCollapsed: boolean;
  isPending: boolean;
  deleteText: string;
  reorderText: string;
  onDelete: () => void;
  onNavigate: () => void;
};

function SortableLabel({
  label,
  active,
  isDesktopCollapsed,
  isPending,
  deleteText,
  reorderText,
  onDelete,
  onNavigate
}: SortableLabelProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({
    id: label.id,
    transition: {
      duration: 160,
      easing: "cubic-bezier(0.2, 0, 0, 1)"
    }
  });
  const href = `/labels/${encodeURIComponent(label.name)}`;
  const iconConfig = label.icon ? labelIconConfig[label.icon] : undefined;
  const LabelIcon = iconConfig?.icon ?? Tag;

  return (
    <div
      ref={setNodeRef}
      style={{
        position: "relative",
        zIndex: isDragging ? 40 : undefined,
        transform: CSS.Transform.toString(transform),
        transition
      }}
      className={clsx(
        "keep-sidebar-link group/label flex h-12 items-center rounded-r-full text-sm font-medium transition-[background,color,box-shadow,opacity,transform]",
        isDesktopCollapsed && "md:justify-center md:rounded-full",
        isDragging && "opacity-25",
        !isDragging && (
          active
            ? "bg-[#feefc3] text-[#202124]"
            : "text-[#3c4043] hover:bg-[#f1f3f4]"
        )
      )}
    >
      <button
        type="button"
        aria-label={`${reorderText}: ${label.name}`}
        title={reorderText}
        className={clsx(
          "grid h-11 w-9 max-md:w-11 shrink-0 touch-none cursor-grab select-none place-items-center rounded-full text-[#5f6368] transition hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fbbc04] active:cursor-grabbing",
          "opacity-100 md:opacity-0 md:group-hover/label:opacity-100 md:focus-visible:opacity-100",
          isDesktopCollapsed && "md:hidden"
        )}
        {...attributes}
        {...listeners}
      >
        <GripVertical size={18} aria-hidden />
      </button>
      <Link
        href={href}
        onClick={onNavigate}
        title={label.name}
        aria-current={active ? "page" : undefined}
        className={clsx(
          "flex h-full min-w-0 flex-1 items-center gap-3",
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
        aria-label={`${deleteText}: ${label.name}`}
        title={deleteText}
        disabled={isPending}
        className={clsx(
          "mr-1 grid h-9 w-9 max-md:h-11 max-md:w-11 shrink-0 place-items-center rounded-full text-[#5f6368] opacity-100 transition hover:bg-black/10 hover:text-[#d93025] disabled:opacity-40 md:opacity-0 md:group-hover/label:opacity-100 md:focus-visible:opacity-100",
          isDesktopCollapsed && "md:hidden"
        )}
        onClick={onDelete}
      >
        <Trash2 size={17} />
      </button>
    </div>
  );
}

export function Sidebar({ labels, isMobileOpen, isDesktopCollapsed, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const incomingLabelOrder = labels
    .map((label) => `${label.id}:${label.position}`)
    .join("|");
  const [orderedLabels, setOrderedLabels] = useState(labels);
  const [knownLabelOrder, setKnownLabelOrder] = useState(incomingLabelOrder);
  const [activeLabelId, setActiveLabelId] = useState<string | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const saveQueue = useRef(Promise.resolve());
  const { t } = useLanguage();
  const confirm = useConfirmDialog();
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 3 }
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates
    })
  );

  useEffect(() => {
    if (!isMobileOpen) return;
    const trigger = document.getElementById("mobile-navigation-trigger");
    closeButtonRef.current?.focus({ preventScroll: true });
    return () => trigger?.focus({ preventScroll: true });
  }, [isMobileOpen]);

  if (incomingLabelOrder !== knownLabelOrder) {
    setKnownLabelOrder(incomingLabelOrder);
    setOrderedLabels(labels);
  }

  async function handleDeleteLabel(id: string, name: string, href: string) {
    const confirmed = await confirm({
      message: t("deleteLabelConfirm").replace("{name}", name),
      confirmLabel: t("deleteLabel")
    });
    if (!confirmed) return;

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

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveLabelId(null);
    if (!over || active.id === over.id) return;

    const oldIndex = orderedLabels.findIndex((label) => label.id === active.id);
    const newIndex = orderedLabels.findIndex((label) => label.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const nextLabels = arrayMove(orderedLabels, oldIndex, newIndex);
    const nextIds = nextLabels.map((label) => label.id);
    setOrderedLabels(nextLabels);

    saveQueue.current = saveQueue.current.then(async () => {
      const result = await reorderLabels(nextIds);
      if (!result.ok) {
        router.refresh();
      }
    });
  }

  function handleDragStart({ active }: DragStartEvent) {
    setActiveLabelId(String(active.id));
  }

  const activeLabel = activeLabelId
    ? orderedLabels.find((label) => label.id === activeLabelId)
    : undefined;
  const activeLabelIconConfig = activeLabel?.icon
    ? labelIconConfig[activeLabel.icon]
    : undefined;
  const ActiveLabelIcon = activeLabelIconConfig?.icon ?? Tag;

  return (
    <aside
      id="app-navigation"
      role={isMobileOpen ? "dialog" : undefined}
      aria-modal={isMobileOpen || undefined}
      aria-label={isMobileOpen ? t("menuOpen") : undefined}
      data-mobile-open={isMobileOpen}
      onKeyDown={(event) => {
        if (!isMobileOpen || event.defaultPrevented) return;
        if (event.key === "Escape" && !activeLabelId) {
          event.preventDefault();
          onNavigate();
        } else {
          keepFocusInside(event);
        }
      }}
      className={clsx(
        "keep-sidebar fixed bottom-0 left-0 top-16 z-30 w-72 overflow-y-auto overscroll-contain border-r border-[#e0e0e0] bg-white py-2 transition-[transform,width,border-color] duration-200 ease-out md:translate-x-0",
        isMobileOpen
          ? "translate-x-0 max-md:top-0 max-md:z-50 max-md:w-[min(18rem,calc(100%-3rem))] max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))]"
          : "-translate-x-full max-md:invisible",
        isDesktopCollapsed && "md:w-20 md:border-transparent"
      )}
    >
      <div className="flex items-center justify-end px-3 md:hidden">
        <button
          ref={closeButtonRef}
          type="button"
          aria-label={t("close")}
          className="grid h-11 w-11 place-items-center rounded-full text-[#5f6368] hover:bg-[#f1f3f4]"
          onClick={onNavigate}
        >
          <X size={22} aria-hidden />
        </button>
      </div>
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
              aria-current={active ? "page" : undefined}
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
        {orderedLabels.length === 0 ? (
          <div
            className={clsx(
              "keep-sidebar-section px-6 py-3 text-sm text-[#5f6368]",
              isDesktopCollapsed && "md:hidden"
            )}
          >
            {t("noLabels")}
          </div>
        ) : (
          <DndContext
            id="sidebar-labels"
            sensors={sensors}
            collisionDetection={closestCenter}
            measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
            autoScroll={{ acceleration: 6, threshold: { x: 0.1, y: 0.16 } }}
            onDragStart={handleDragStart}
            onDragCancel={() => setActiveLabelId(null)}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={orderedLabels.map((label) => label.id)}
              strategy={verticalListSortingStrategy}
            >
              {orderedLabels.map((label) => {
                const href = `/labels/${encodeURIComponent(label.name)}`;

                return (
                  <SortableLabel
                    key={label.id}
                    label={label}
                    active={pathname === href}
                    isDesktopCollapsed={isDesktopCollapsed}
                    isPending={isPending}
                    deleteText={t("deleteLabel")}
                    reorderText={t("reorderLabel")}
                    onDelete={() => handleDeleteLabel(label.id, label.name, href)}
                    onNavigate={onNavigate}
                  />
                );
              })}
            </SortableContext>
            <DragOverlay
              dropAnimation={{
                duration: 160,
                easing: "cubic-bezier(0.2, 0, 0, 1)"
              }}
            >
              {activeLabel ? (
                <div className="flex h-12 w-[17.25rem] items-center rounded-r-full bg-white pr-3 text-sm font-medium text-[#3c4043] shadow-[0_8px_24px_rgba(60,64,67,0.28)] ring-1 ring-black/10">
                  <span className="grid h-11 w-9 shrink-0 place-items-center text-[#5f6368]">
                    <GripVertical size={18} aria-hidden />
                  </span>
                  <span
                    className={clsx(
                      "grid h-9 w-9 shrink-0 place-items-center rounded-full",
                      activeLabelIconConfig?.className
                    )}
                  >
                    <ActiveLabelIcon size={20} />
                  </span>
                  <span className="ml-3 truncate">
                    {activeLabel.name} ({activeLabel.noteCount})
                  </span>
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        )}
      </nav>
    </aside>
  );
}
