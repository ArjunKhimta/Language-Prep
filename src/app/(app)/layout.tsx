import Link from "next/link";
import { LogoutButton } from "@/components/LogoutButton";
import { Wordmark } from "@/components/Wordmark";

// Layout for logged-in, onboarded users. The proxy (src/proxy.ts) sends
// everyone else to /login or /onboarding before this renders.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-10 border-b-4 border-wine-800 bg-wine-600">
        <div className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/learn"
            className="flex min-h-11 items-center rounded-lg text-2xl focus-visible:outline-3 focus-visible:outline-gold-400"
          >
            <Wordmark onDark />
          </Link>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 sm:px-6 py-8">{children}</main>
    </>
  );
}
