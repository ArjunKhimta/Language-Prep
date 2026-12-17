import type { Metadata } from "next";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/current-user";

export const metadata: Metadata = { title: "Learn · Language Prep" };

// Placeholder until M2 adds the learning path.
export default function LearnPage() {
  return (
    <Suspense fallback={<p className="text-slate-500">Loading…</p>}>
      <Welcome />
    </Suspense>
  );
}

async function Welcome() {
  const user = await getCurrentUser();
  if (!user) {
    return <p className="text-slate-600">Your session has ended. Please log out and log in again.</p>;
  }
  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <h1 className="text-2xl font-bold">Hallo, {user.name}!</h1>
      <p className="mt-2 text-slate-600">
        Daily goal: {user.dailyXpGoal} XP. Your learning path is coming in the next milestone.
      </p>
    </section>
  );
}
