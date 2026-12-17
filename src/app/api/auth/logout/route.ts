import { clearSessionCookie } from "@/lib/auth/current-user";

export async function POST() {
  await clearSessionCookie();
  return new Response(null, { status: 204 });
}
