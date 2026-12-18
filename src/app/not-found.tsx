import type { Metadata } from "next";
import Link from "next/link";
import { StatusPage } from "@/components/StatusPage";
import { primaryButton } from "@/components/styles";

export const metadata: Metadata = { title: "Not found · Language Prep" };

// Any unknown URL, and a lesson that doesn't exist. The path link goes to
// login first when nobody is logged in (src/proxy.ts).
export default function NotFound() {
  return (
    <StatusPage title="We couldn't find that page">
      <p className="mt-2 text-base text-stone-600">The link may be old, or the lesson may have moved.</p>
      <Link href="/learn" className={`${primaryButton} mt-6`}>
        Back to your path
      </Link>
    </StatusPage>
  );
}
