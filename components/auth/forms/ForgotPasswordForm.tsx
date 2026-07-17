"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset } from "@/app/actions/auth-actions";
import { AuthSubmitButton } from "@/components/auth/ui/AuthSubmitButton";

export function ForgotPasswordForm() {
  const [state, action] = useActionState(requestPasswordReset, {});

  return (
    <form action={action} className="space-y-5">
      <label className="block text-sm font-semibold text-[#3c4043]">
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          className="mt-2 h-12 w-full rounded-xl border border-[#dadce0] bg-white px-4 text-[#202124] outline-none transition hover:border-[#bdc1c6] focus:border-[#f9ab00] focus:ring-4 focus:ring-[#fbbc04]/15"
        />
      </label>
      {state.error ? <p className="rounded-xl border border-[#f1c7c3] bg-[#fce8e6] px-3.5 py-3 text-sm text-[#b3261e]">{state.error}</p> : null}
      {state.ok ? (
        <div className="rounded-xl border border-[#cde7d8] bg-[#f1fbf5] p-3.5 text-sm text-[#137333]">
          If the account exists, a reset link has been prepared.
          {state.resetUrl ? (
            <Link href={state.resetUrl} className="mt-2 block font-semibold text-[#202124] underline decoration-[#81c995] decoration-2 underline-offset-4">
              Open reset link
            </Link>
          ) : null}
        </div>
      ) : null}
      <AuthSubmitButton pendingText="Preparing link...">Send reset link</AuthSubmitButton>
    </form>
  );
}
