import { cookies } from "next/headers";
import { db } from "@/lib/db";
import type { User } from "@/generated/prisma/client";
import { SESSION_COOKIE, sessionCookieOptions, signSession, verifySession, type Session } from "./session";

/** The logged-in user, loaded from the database, or null. */
export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const session = await verifySession(cookieStore.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  return db.user.findUnique({ where: { id: session.userId } });
}

/** Sets the session cookie. Only callable from route handlers and server actions. */
export async function setSessionCookie(session: Session): Promise<void> {
  const token = await signSession(session);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, sessionCookieOptions());
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}
