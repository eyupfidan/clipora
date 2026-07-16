import { clsx } from "clsx";
import { useId } from "react";

type BrandMarkProps = {
  className?: string;
  title?: string;
};

export function BrandMark({ className, title }: BrandMarkProps) {
  const gradientId = useId();

  return (
    <svg
      viewBox="0 0 64 64"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : "true"}
      className={clsx("shrink-0", className)}
      xmlns="http://www.w3.org/2000/svg"
    >
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient id={gradientId} x1="17" y1="9" x2="45" y2="47" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFD93D" />
          <stop offset="1" stopColor="#F9AB00" />
        </linearGradient>
      </defs>
      <path
        d="M50 27.5C50 16.73 41.94 8 32 8s-18 8.73-18 19.5c0 6.61 3.04 12.46 7.69 15.98 1.5 1.14 2.31 2.68 2.31 4.27V49h16v-1.25c0-1.59.81-3.13 2.31-4.27C46.96 39.96 50 34.11 50 27.5Z"
        fill={`url(#${gradientId})`}
      />
      <path
        d="M27 49h10v3.25A3.75 3.75 0 0 1 33.25 56h-2.5A3.75 3.75 0 0 1 27 52.25V49Z"
        fill="#F57C00"
      />
      <path d="M25 47h14v5H25z" fill="#FFF8E1" />
      <path
        d="M35.5 22.5h-5.75a5.25 5.25 0 0 0 0 10.5h6.5a3.75 3.75 0 0 0 0-7.5H31"
        fill="none"
        stroke="#fff"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type BrandProps = {
  className?: string;
  markClassName?: string;
  name?: string;
  hideNameOnMobile?: boolean;
};

export function Brand({
  className,
  markClassName,
  name = "Clipora",
  hideNameOnMobile = false
}: BrandProps) {
  return (
    <span className={clsx("inline-flex items-center gap-2.5", className)}>
      <BrandMark className={clsx("h-9 w-9", markClassName)} />
      <span className={clsx("tracking-[-0.02em]", hideNameOnMobile && "hidden sm:inline")}>{name}</span>
    </span>
  );
}
