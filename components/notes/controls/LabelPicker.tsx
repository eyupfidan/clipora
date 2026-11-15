"use client";

import { Plus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import type { LabelSummary } from "@/types/note";

type LabelPickerProps = {
  availableLabels: LabelSummary[];
  selectedNames: string[];
  onChange: (labels: string[]) => void;
  showOnHomepage: boolean;
  onShowOnHomepageChange: (showOnHomepage: boolean) => void;
};

export function LabelPicker({
  availableLabels,
  selectedNames,
  onChange,
  showOnHomepage,
  onShowOnHomepageChange
}: LabelPickerProps) {
  const [draft, setDraft] = useState("");
  const { t } = useLanguage();
  const selectedSet = useMemo(
    () => new Set(selectedNames.map((name) => name.toLocaleLowerCase("tr-TR"))),
    [selectedNames]
  );

  function toggleLabel(name: string) {
    const key = name.toLocaleLowerCase("tr-TR");
    if (selectedSet.has(key)) {
      const nextLabels = selectedNames.filter((label) => label.toLocaleLowerCase("tr-TR") !== key);
      onChange(nextLabels);
      if (nextLabels.length === 0) onShowOnHomepageChange(true);
      return;
    }
    onChange([...selectedNames, name]);
  }

  function addDraft() {
    const name = draft.trim();
    if (!name || selectedSet.has(name.toLocaleLowerCase("tr-TR"))) return;
    onChange([...selectedNames, name]);
    setDraft("");
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {selectedNames.map((name) => (
          <span
            key={name}
            className="inline-flex max-w-full items-center gap-1 rounded-full bg-black/10 px-3 py-1 text-xs"
          >
            <span className="truncate">{name}</span>
            <button type="button" aria-label={`${t("removeLabel")}: ${name}`} onClick={() => toggleLabel(name)}>
              <X size={14} />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addDraft();
            }
          }}
          aria-label={t("addLabel")}
          placeholder={t("addLabel")}
          className="h-9 max-sm:h-11 min-w-0 flex-1 rounded border border-[#dadce0] bg-white/70 px-3 text-sm outline-none focus:border-[#1a73e8]"
        />
        <button
          type="button"
          aria-label={t("addLabel")}
          className="grid h-9 w-9 max-sm:h-11 max-sm:w-11 shrink-0 place-items-center rounded-full hover:bg-black/10"
          onClick={addDraft}
        >
          <Plus size={18} />
        </button>
      </div>
      {availableLabels.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {availableLabels.map((label) => (
            <button
              key={label.id}
              type="button"
              className="rounded-full border border-[#dadce0] px-3 py-1 max-sm:min-h-9 text-xs hover:bg-black/5"
              onClick={() => toggleLabel(label.name)}
            >
              {label.name}
            </button>
          ))}
        </div>
      ) : null}
      {selectedNames.length > 0 ? (
        <label className="flex cursor-pointer items-center gap-2 text-sm text-[#3c4043]">
          <input
            type="checkbox"
            checked={showOnHomepage}
            onChange={(event) => onShowOnHomepageChange(event.target.checked)}
            className="h-4 w-4 accent-[#1a73e8]"
          />
          <span>{t("showOnHomepage")}</span>
        </label>
      ) : null}
    </div>
  );
}
