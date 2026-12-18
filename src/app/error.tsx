"use client";

import Link from "next/link";
import { useEffect } from "react";
import { StatusPage } from "@/components/StatusPage";
import { primaryButton, secondaryButton } from "@/components/styles";

// Shown when a page fails to render (for example the database is briefly
// unreachable). No technical details: Next.js only sends a digest to the
// browser, and the real error is in the server logs.
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Page error", error.digest ?? "");
  }, [error]);

  return (
    <StatusPage title="Something went wrong">
      <p className="mt-2 text-base text-stone-600">Your progress is saved. Try again, or go back to your path.</p>
      <div className="mt-6 space-y-4">
        <button type="button" onClick={reset} className={`${primaryButton}`}>
          Try again
        </button>
        <Link href="/learn" className={`${secondaryButton} w-full`}>
          Back to your path
        </Link>
      </div>
    </StatusPage>
  );
}
