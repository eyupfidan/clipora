"use client";

import { Chrome } from "lucide-react";
import { signIn } from "next-auth/react";

type GoogleSignInButtonProps = {
  configured: boolean;
};

export function GoogleSignInButton({ configured }: GoogleSignInButtonProps) {
  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={!configured}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#dadce0] bg-white px-4 text-sm font-semibold text-[#3c4043] transition hover:bg-[#f8fafd] disabled:cursor-not-allowed disabled:opacity-60"
        onClick={() => signIn("google", { callbackUrl: "/" })}
      >
        <Chrome size={18} />
        Continue with Google
      </button>
      {!configured ? (
        <p className="text-xs text-[#b06000]">
          Add Google OAuth env values to enable this button.
        </p>
      ) : null}
    </div>
  );
}
