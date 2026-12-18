"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { link, primaryButton, textInput } from "./styles";

type Mode = "login" | "signup";

/** Only follow "next" when it's a path on this site, never another domain. */
function safeNext(next: string | null): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  return next;
}

export function AuthForm({ mode }: { mode: Mode }) {
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const isSignup = mode === "signup";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form.entries());

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        setPending(false);
        return;
      }
      const target = data.user?.onboarded ? (safeNext(searchParams.get("next")) ?? "/learn") : "/onboarding";
      // A full page load, so every part of the app sees the new session cookie.
      window.location.assign(target);
    } catch {
      setError("Can't reach the server. Check your connection and try again.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      {isSignup && (
        <label className="block space-y-2">
          <span className="text-sm font-semibold text-stone-700">Name</span>
          <input
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={50}
            aria-describedby="name-note"
            className={textInput}
          />
          <span id="name-note" className="block text-base text-stone-600">
            Your first name appears on the weekly leaderboard.
          </span>
        </label>
      )}
      <label className="block space-y-2">
        <span className="text-sm font-semibold text-stone-700">Email</span>
        <input name="email" type="email" autoComplete="email" inputMode="email" required className={textInput} />
      </label>
      <label className="block space-y-2">
        <span className="text-sm font-semibold text-stone-700">Password</span>
        <input
          name="password"
          type="password"
          autoComplete={isSignup ? "new-password" : "current-password"}
          required
          minLength={isSignup ? 8 : undefined}
          className={textInput}
        />
        {isSignup && <span className="block text-base text-stone-500">At least 8 characters.</span>}
      </label>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-4 text-base text-red-700">
          {error}
        </p>
      )}

      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Please wait…" : isSignup ? "Create account" : "Log in"}
      </button>

      <p className="text-center text-base text-stone-600">
        {isSignup ? "Already have an account? " : "New here? "}
        <Link
          href={isSignup ? "/login" : "/signup"}
          className={`${link} inline-flex min-h-12 items-center`}
        >
          {isSignup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}
