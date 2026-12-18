import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { OnboardingForm } from "@/components/OnboardingForm";
import { Wordmark } from "@/components/Wordmark";
import { PaperShapes } from "@/components/decor/PaperShapes";

export const metadata: Metadata = { title: "Get started · Language Prep" };

// The proxy only lets logged-in users who haven't onboarded reach this page.
export default function OnboardingPage() {
  return (
    <div className="relative isolate flex flex-1 flex-col overflow-hidden">
      <PaperShapes placement="onboarding" />
      <main className="mx-auto w-full max-w-lg flex-1 px-4 pt-16 pb-10 sm:px-6 sm:py-16">
        <p className="mb-10 text-center text-4xl sm:text-5xl">
          <Wordmark />
        </p>
        <Suspense fallback={<p className="text-center text-stone-600">Loading courses…</p>}>
          <CourseStep />
        </Suspense>
      </main>
    </div>
  );
}

async function CourseStep() {
  await connection(); // read the courses at request time, not at build time
  const courses = await db.course.findMany({
    select: { id: true, name: true, languageCode: true, isAvailable: true },
    orderBy: [{ isAvailable: "desc" }, { name: "asc" }],
  });
  return <OnboardingForm courses={courses} />;
}
