import Link from "next/link";
import { LogoutButton } from "@/components/LogoutButton";

// Layout for logged-in, onboarded users. The proxy (src/proxy.ts) sends
// everyone else to /login or /onboarding before this renders.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between px-4">
          <Link href="/learn" className="flex min-h-11 items-center text-lg font-bold tracking-tight text-teal-700">
            Language Prep
          </Link>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">{children}</main>
    </>
  );
}
