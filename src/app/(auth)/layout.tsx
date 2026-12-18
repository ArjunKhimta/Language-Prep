import { Highlight } from "@/components/Highlight";
import { Wordmark } from "@/components/Wordmark";
import { PaperShapes } from "@/components/decor/PaperShapes";
import { card } from "@/components/styles";
import { TAGLINE } from "@/lib/feedback-words";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate flex flex-1 flex-col overflow-hidden">
      <PaperShapes placement="auth" />
      {/* On phones the logo sits 80px down (pt-16 + mt-4), clear of the corner shapes. */}
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 pt-16 pb-12 sm:px-6 sm:py-12">
        <p className="mt-4 text-center text-4xl sm:mt-0 sm:text-5xl">
          <Wordmark />
        </p>
        <p className="mt-8 text-center font-display text-2xl leading-snug font-black text-wine-700 min-[360px]:text-[1.75rem] sm:text-3xl" lang="de">
          {TAGLINE.de[0]}{" "}
          <span className="mt-2 inline-block whitespace-nowrap">
            <Highlight>{TAGLINE.de[1]}</Highlight>
          </span>
        </p>
        <p className="mt-2 text-center text-base text-stone-600">{TAGLINE.en}</p>
        <div className={`${card} mt-8 p-6 sm:p-8`}>{children}</div>
      </main>
    </div>
  );
}
