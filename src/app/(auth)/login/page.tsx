import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Log in · Language Prep" };

export default function LoginPage() {
  return (
    <>
      <h1 className="mb-2 text-2xl text-stone-900">Welcome back</h1>
      <p className="mb-6 text-stone-600">Log in to keep your streak going.</p>
      {/* AuthForm reads ?next= from the URL, which needs a Suspense boundary. */}
      <Suspense>
        <AuthForm mode="login" />
      </Suspense>
    </>
  );
}
