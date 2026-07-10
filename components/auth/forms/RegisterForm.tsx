"use client";

import { useActionState } from "react";
import { registerUser } from "@/app/actions/auth-actions";
import { AuthSubmitButton } from "@/components/auth/ui/AuthSubmitButton";

export function RegisterForm() {
  const [state, action] = useActionState(registerUser, {});

  return (
    <form action={action} className="space-y-4">
      <label className="block text-sm font-medium text-[#3c4043]">
        Name
        <input
          name="name"
          autoComplete="name"
          required
          className="mt-2 h-11 w-full rounded-lg border border-[#dadce0] px-3 outline-none transition focus:border-[#1a73e8]"
        />
      </label>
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
      <label className="block text-sm font-medium text-[#3c4043]">
        Password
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
      <AuthSubmitButton pendingText="Creating account...">Create account</AuthSubmitButton>
    </form>
  );
}
