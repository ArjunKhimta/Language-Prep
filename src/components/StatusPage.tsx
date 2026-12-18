import { Wordmark } from "./Wordmark";
import { PaperShapes } from "./decor/PaperShapes";
import { card } from "./styles";

// The shell for the 404 and error pages: logo, a calm card and the paper
// shapes from the empty states. Works with or without a logged-in user.
export function StatusPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="relative isolate flex flex-1 flex-col overflow-hidden">
      <PaperShapes placement="empty" />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 pt-16 pb-12 sm:px-6 sm:py-12">
        <p className="mt-4 text-center text-3xl sm:mt-0 sm:text-4xl">
          <Wordmark />
        </p>
        <section className={`${card} mt-8 p-6 text-center sm:p-8`}>
          <h1 className="text-2xl text-stone-900">{title}</h1>
          {children}
        </section>
      </main>
    </div>
  );
}
