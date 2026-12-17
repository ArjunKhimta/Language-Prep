import { Wordmark } from "@/components/Wordmark";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-10">
      <p className="mb-8 text-center text-4xl">
        <Wordmark />
      </p>
      <div className="rounded-3xl border-2 border-stone-200 bg-white p-6 sm:p-8">{children}</div>
    </main>
  );
}
