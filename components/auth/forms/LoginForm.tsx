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

      setError(
        result?.error === "TooManyAttempts"
          ? "Too many sign-in attempts. Please try again in a few minutes."
          : "Email or password is incorrect."
      );
    });
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <label className="block text-sm font-semibold text-[#3c4043]">
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          className="mt-2 h-12 w-full rounded-xl border border-[#dadce0] bg-white px-4 text-[#202124] outline-none transition placeholder:text-[#9aa0a6] hover:border-[#bdc1c6] focus:border-[#f9ab00] focus:ring-4 focus:ring-[#fbbc04]/15"
        />
      </label>
      <label className="block text-sm font-semibold text-[#3c4043]">
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="mt-2 h-12 w-full rounded-xl border border-[#dadce0] bg-white px-4 text-[#202124] outline-none transition hover:border-[#bdc1c6] focus:border-[#f9ab00] focus:ring-4 focus:ring-[#fbbc04]/15"
        />
      </label>
      {error ? <p className="rounded-xl border border-[#f1c7c3] bg-[#fce8e6] px-3.5 py-3 text-sm text-[#b3261e]">{error}</p> : null}
      <button
        type="submit"
        disabled={isPending}
        className="h-12 w-full rounded-xl bg-[#202124] px-4 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(32,33,36,0.16)] transition hover:-translate-y-0.5 hover:bg-[#3c4043] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f9ab00] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
      >
        {isPending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
