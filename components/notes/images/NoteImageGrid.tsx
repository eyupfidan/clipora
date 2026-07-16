"use client";

import Image from "next/image";
import { X } from "lucide-react";
import { clsx } from "clsx";
import { useLanguage } from "@/components/providers/LanguageProvider";

export type NoteImageItem = {
  id: string;
  src: string;
  alt: string;
};

type NoteImageGridProps = {
  images: NoteImageItem[];
  onRemove?: (id: string) => void;
  className?: string;
};

export function NoteImageGrid({ images, onRemove, className }: NoteImageGridProps) {
  const { t } = useLanguage();
  if (images.length === 0) return null;

  return (
    <div className={clsx("grid gap-1 overflow-hidden", images.length === 1 ? "grid-cols-1" : "grid-cols-2", className)}>
      {images.map((image) => (
        <div
          key={image.id}
          className={clsx(
            "group/image relative bg-black/5",
            images.length === 1 ? "aspect-[16/9]" : "aspect-square"
          )}
        >
          <Image src={image.src} alt={image.alt} fill unoptimized sizes="(max-width: 768px) 100vw, 640px" className="object-cover" />
          {onRemove ? (
            <button
              type="button"
              aria-label={t("removeImage")}
              className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-[#202124]/75 text-white opacity-100 shadow-sm transition hover:bg-[#202124] md:opacity-0 md:group-hover/image:opacity-100 md:focus-visible:opacity-100"
              onClick={() => onRemove(image.id)}
            >
              <X size={18} />
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}
