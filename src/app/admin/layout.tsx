import type { Metadata } from "next";
import Link from "next/link";
import { LogoutButton } from "@/components/LogoutButton";
import { Wordmark } from "@/components/Wordmark";

export const metadata: Metadata = { title: "Admin · Language Prep", robots: { index: false } };

// The admin panel for lessons (DECISIONS.md §13). The proxy only lets logged-in
// users through; each page checks the role in the database and shows the 404
// page to anyone who isn't an admin or the read-only demo admin.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-10 border-b-4 border-wine-800 bg-wine-600">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href="/admin"
            className="flex min-h-12 items-center gap-2 rounded-lg text-2xl focus-visible:outline-3 focus-visible:outline-gold-400"
          >
            <Wordmark onDark />
            <span className="rounded-md bg-wine-800 px-2 py-1 font-display text-xs font-extrabold uppercase tracking-wider text-white">Admin</span>
          </Link>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 sm:px-6 py-8">{children}</main>
    </>
  );
}
