import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Sign up · Language Prep" };

export default function SignupPage() {
  return (
    <>
      <h1 className="mb-2 text-2xl text-stone-900">Start learning German</h1>
      <p className="mb-6 text-stone-600">Five minutes a day, one lesson at a time.</p>
      <Suspense>
        <AuthForm mode="signup" />
      </Suspense>
    </>
  );
}
