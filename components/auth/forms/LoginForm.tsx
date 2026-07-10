"use client";

import { useState, useTransition } from "react";
import type { FormEvent } from "react";
import { signIn } from "next-auth/react";

export function LoginForm() {
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");

    startTransition(async () => {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
        callbackUrl: "/"
      });

      if (result?.ok) {
        window.location.assign(result.url ?? "/");
        return;
      }

      setError("Email or password is incorrect.");
    });
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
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
          autoComplete="current-password"
          required
          className="mt-2 h-11 w-full rounded-lg border border-[#dadce0] px-3 outline-none transition focus:border-[#1a73e8]"
        />
      </label>
      {error ? <p className="text-sm text-[#b3261e]">{error}</p> : null}
      <button
        type="submit"
        disabled={isPending}
        className="h-11 w-full rounded-lg bg-[#1a73e8] px-4 text-sm font-semibold text-white transition hover:bg-[#1558b0] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isPending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
