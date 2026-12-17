import { redirect } from "next/navigation";

// The proxy normally sends "/" to /login or /learn before this renders.
export default function Home() {
  redirect("/learn");
}
