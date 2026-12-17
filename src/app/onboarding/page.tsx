import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { OnboardingForm } from "@/components/OnboardingForm";

export const metadata: Metadata = { title: "Get started · Language Prep" };

// The proxy only lets logged-in users who haven't onboarded reach this page.
export default function OnboardingPage() {
  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-5 py-8 sm:py-12">
      <p className="mb-6 text-center text-lg font-bold tracking-tight text-teal-700">Language Prep</p>
      <Suspense fallback={<p className="text-center text-slate-500">Loading courses…</p>}>
        <CourseStep />
      </Suspense>
    </main>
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
