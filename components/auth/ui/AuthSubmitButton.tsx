"use client";

import { useFormStatus } from "react-dom";

type AuthSubmitButtonProps = {
  children: React.ReactNode;
  pendingText: string;
};

export function AuthSubmitButton({ children, pendingText }: AuthSubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="h-12 w-full rounded-xl bg-[#202124] px-4 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(32,33,36,0.16)] transition hover:-translate-y-0.5 hover:bg-[#3c4043] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f9ab00] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
    >
      {pending ? pendingText : children}
    </button>
  );
}
