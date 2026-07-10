"use client";

import { Chrome } from "lucide-react";
import { signIn } from "next-auth/react";

export function GoogleSignInButton() {
  return (
    <button
      type="button"
      className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#dadce0] bg-white px-4 text-sm font-semibold text-[#3c4043] transition hover:bg-[#f8fafd]"
      onClick={() => signIn("google", { callbackUrl: "/" })}
    >
      <Chrome size={18} />
      Continue with Google
    </button>
  );
}
