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
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <label className="block text-sm font-medium text-[#3c4043]">
        New password
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          className="mt-2 h-11 w-full rounded-lg border border-[#dadce0] px-3 outline-none transition focus:border-[#1a73e8]"
        />
      </label>
      {state.error ? <p className="text-sm text-[#b3261e]">{state.error}</p> : null}
      <AuthSubmitButton pendingText="Updating password...">Update password</AuthSubmitButton>
    </form>
  );
}
