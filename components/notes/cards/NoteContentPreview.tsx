"use client";

import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import { LinkedText } from "@/components/notes/cards/LinkedText";
import { useLanguage } from "@/components/providers/LanguageProvider";
import {
  hasChecklistContent,
  parseChecklistItems,
} from "@/lib/notes/note-content";

const COMPACT_CHECKLIST_LIMIT = 10;

type NoteContentPreviewProps = {
  content: string;
  compact?: boolean;
  onChecklistToggle?: (index: number, checked: boolean) => void;
  disabled?: boolean;
  searchQuery?: string;
};

export function NoteContentPreview({
  content,
  compact,
  onChecklistToggle,
  disabled,
  searchQuery,
}: NoteContentPreviewProps) {
  const { t } = useLanguage();
  const [showCompleted, setShowCompleted] = useState(true);

  if (!content) return null;

  if (hasChecklistContent(content)) {
    const items = parseChecklistItems(content);
    const activeItems = items
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => !item.checked);
    const completedItems = items
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => item.checked);
    const visibleActiveItems = compact
      ? activeItems.slice(0, COMPACT_CHECKLIST_LIMIT)
      : activeItems;
    const remainingLimit = compact
      ? Math.max(0, COMPACT_CHECKLIST_LIMIT - visibleActiveItems.length)
      : completedItems.length;
    const visibleCompletedItems = completedItems.slice(0, remainingLimit);
    const hiddenItemCount =
      items.length - visibleActiveItems.length - visibleCompletedItems.length;

    const renderItem = ({ item, index }: (typeof activeItems)[number]) => (
      <li
        key={`${item.text}-${index}`}
        className={
          compact
            ? "flex min-w-0 items-start gap-3"
            : "flex min-w-0 items-start gap-2"
        }
      >
        <input
          type="checkbox"
          aria-label={t("toggleListItem")}
          checked={item.checked}
          disabled={disabled}
          className="mt-1 h-4 w-4 shrink-0 accent-[#5f6368]"
          onClick={(event) => event.stopPropagation()}
          onMouseDown={(event) => event.stopPropagation()}
          onChange={(event) =>
            onChecklistToggle?.(index, event.target.checked)
          }
        />
        <LinkedText
          text={item.text}
          highlight={searchQuery}
          className={
            item.checked
              ? "min-w-0 break-words [overflow-wrap:anywhere] text-[#5f6368] line-through"
              : "min-w-0 break-words [overflow-wrap:anywhere]"
          }
        />
      </li>
    );

    return (
      <div
        className={
          compact
            ? "mt-4 space-y-2 text-sm leading-6"
            : "mt-2 space-y-1.5 text-sm leading-6"
        }
      >
        <ul className="space-y-2">{visibleActiveItems.map(renderItem)}</ul>
        {completedItems.length > 0 ? (
          <div className="border-t border-black/10 pt-1">
            <button
              type="button"
              aria-expanded={showCompleted}
              className="flex w-full items-center gap-1 py-1 text-left text-xs text-[#5f6368]"
              onClick={(event) => {
                event.stopPropagation();
                setShowCompleted((visible) => !visible);
              }}
              onMouseDown={(event) => event.stopPropagation()}
            >
              {showCompleted ? (
                <ChevronDown size={14} />
              ) : (
                <ChevronRight size={14} />
              )}
              {t("completedItems").replace(
                "{count}",
                String(completedItems.length),
              )}
            </button>
            {showCompleted ? (
              <ul className="mt-1 space-y-2">
                {visibleCompletedItems.map(renderItem)}
              </ul>
            ) : null}
          </div>
        ) : null}
        {compact && hiddenItemCount > 0 ? (
          <div className="pl-7 text-xs text-[#5f6368]">
            {t("moreItems").replace("{count}", String(hiddenItemCount))}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <p
      className={
        compact
          ? "mt-4 whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-6"
          : "mt-2 whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-6"
      }
    >
      <LinkedText text={content} highlight={searchQuery} />
    </p>
  );
}
