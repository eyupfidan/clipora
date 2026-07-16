"use client";

import { useLayoutEffect, useRef } from "react";

type AutoResizeTextareaProps = Omit<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>,
  "rows"
>;

export function AutoResizeTextarea({ value, onChange, className, ...props }: AutoResizeTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "0px";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      {...props}
      ref={textareaRef}
      value={value}
      rows={1}
      onChange={onChange}
      className={["resize-none overflow-hidden", className].filter(Boolean).join(" ")}
    />
  );
}
