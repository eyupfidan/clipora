import { Fragment } from "react";
import { buildFlexibleSearchRegex } from "@/lib/utils/search";

type HighlightedTextProps = {
  text: string;
  query?: string;
};

export function HighlightedText({ text, query }: HighlightedTextProps) {
  const trimmedQuery = query?.trim();

  if (!trimmedQuery) return text;

  const regex = buildFlexibleSearchRegex(trimmedQuery);
  if (!regex) return text;

  const matches = [...text.matchAll(regex)];

  if (matches.length === 0) return text;

  const parts: React.ReactNode[] = [];
  let cursor = 0;

  matches.forEach((match) => {
    const index = match.index;

    if (index > cursor) {
      parts.push(text.slice(cursor, index));
    }

    parts.push(
      <mark
        key={`${index}-${match[0]}`}
        className="bg-[#fbbc04] text-inherit"
      >
        {match[0]}
      </mark>,
    );
    cursor = index + match[0].length;
  });

  if (cursor < text.length) {
    parts.push(text.slice(cursor));
  }

  return (
    <>
      {parts.map((part, index) => (
        <Fragment key={index}>{part}</Fragment>
      ))}
    </>
  );
}
