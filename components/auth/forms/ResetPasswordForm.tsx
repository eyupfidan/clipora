"use client";

import { useActionState } from "react";
import { resetPassword } from "@/app/actions/auth-actions";
import { AuthSubmitButton } from "@/components/auth/ui/AuthSubmitButton";

type ResetPasswordFormProps = {
  token: string;
};

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const [state, action] = useActionState(resetPassword, {});

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="token" value={token} />
      <label className="block text-sm font-semibold text-[#3c4043]">
        New password
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          className="mt-2 h-12 w-full rounded-xl border border-[#dadce0] bg-white px-4 text-[#202124] outline-none transition hover:border-[#bdc1c6] focus:border-[#f9ab00] focus:ring-4 focus:ring-[#fbbc04]/15"
        />
      </label>
      {state.error ? <p className="rounded-xl border border-[#f1c7c3] bg-[#fce8e6] px-3.5 py-3 text-sm text-[#b3261e]">{state.error}</p> : null}
      <AuthSubmitButton pendingText="Updating password...">Update password</AuthSubmitButton>
    </form>
  );
}
