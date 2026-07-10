"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset } from "@/app/actions/auth-actions";
import { AuthSubmitButton } from "@/components/auth/ui/AuthSubmitButton";

export function ForgotPasswordForm() {
  const [state, action] = useActionState(requestPasswordReset, {});

  return (
    <form action={action} className="space-y-4">
      <label className="block text-sm font-medium text-[#3c4043]">
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          className="mt-2 h-11 w-full rounded-lg border border-[#dadce0] px-3 outline-none transition focus:border-[#1a73e8]"
        />
      </label>
      {state.error ? <p className="text-sm text-[#b3261e]">{state.error}</p> : null}
      {state.ok ? (
        <div className="rounded-lg border border-[#cde7d8] bg-[#f1fbf5] p-3 text-sm text-[#137333]">
          If the account exists, a reset link has been prepared.
          {state.resetUrl ? (
            <Link href={state.resetUrl} className="mt-2 block font-semibold text-[#0b57d0]">
              Open reset link
            </Link>
          ) : null}
        </div>
      ) : null}
      <AuthSubmitButton pendingText="Preparing link...">Send reset link</AuthSubmitButton>
    </form>
  );
}
