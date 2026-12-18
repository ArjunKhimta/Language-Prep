"use client";

import { useState } from "react";

export function LogoutButton() {
  const [pending, setPending] = useState(false);

  async function logout() {
    setPending(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      // A full page load on purpose: it throws away the client router cache and
      // the pages Next.js keeps hidden in memory, so the next person on this
      // device can't see the previous user's data.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/login");
    }
  }

  return (
    <button
      type="button"
      onClick={logout}
      disabled={pending}
      className="min-h-11 rounded-xl px-4 font-display text-sm font-extrabold text-wine-100 hover:bg-wine-700 hover:text-white focus-visible:outline-3 focus-visible:outline-gold-400 disabled:opacity-50"
    >
      {pending ? "Logging out…" : "Log out"}
    </button>
  );
}
