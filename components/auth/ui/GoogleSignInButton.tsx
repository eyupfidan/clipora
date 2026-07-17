"use client";

import { Chrome } from "lucide-react";
import { signIn } from "next-auth/react";

export function GoogleSignInButton() {
  return (
    <button
      type="button"
      className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#dadce0] bg-white px-4 text-sm font-semibold text-[#3c4043] shadow-sm transition hover:-translate-y-0.5 hover:border-[#c8ccd0] hover:bg-[#f8fafd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f9ab00] focus-visible:ring-offset-2"
      onClick={() => signIn("google", { callbackUrl: "/" })}
    >
      <Chrome size={18} />
      Continue with Google
    </button>
  );
}
