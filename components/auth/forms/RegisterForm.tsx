"use client";

import { useActionState } from "react";
import { registerUser } from "@/app/actions/auth-actions";
import { AuthSubmitButton } from "@/components/auth/ui/AuthSubmitButton";

export function RegisterForm() {
  const [state, action] = useActionState(registerUser, {});

  return (
    <form action={action} className="space-y-5">
      <label className="block text-sm font-semibold text-[#3c4043]">
        Name
        <input
          name="name"
          autoComplete="name"
          required
          className="mt-2 h-12 w-full rounded-xl border border-[#dadce0] bg-white px-4 text-[#202124] outline-none transition hover:border-[#bdc1c6] focus:border-[#f9ab00] focus:ring-4 focus:ring-[#fbbc04]/15"
        />
      </label>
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
      <label className="block text-sm font-semibold text-[#3c4043]">
        Password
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
      <AuthSubmitButton pendingText="Creating account...">Create account</AuthSubmitButton>
    </form>
  );
}
