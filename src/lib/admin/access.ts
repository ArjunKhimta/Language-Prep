import { jsonError } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/current-user";
import type { User } from "@/generated/prisma/client";
import { canEditContent, canViewAdmin, VIEWER_CANT_SAVE } from "./roles";

// The admin check, against the database on every request: the session token
// only says someone is logged in, not what they may do.

/** For admin API routes: the user, or 401 (logged out) / 403 (not allowed). */
export async function requireAdmin(need: "view" | "edit"): Promise<User | Response> {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "Please log in");
  if (!canViewAdmin(user.role)) return jsonError(403, "Admins only");
  if (need === "edit" && !canEditContent(user.role)) return jsonError(403, VIEWER_CANT_SAVE);
  return user;
}

/** For admin pages: the user if they may open the admin panel, otherwise null (the page shows 404). */
export async function getAdminUser(): Promise<User | null> {
  const user = await getCurrentUser();
  return user && canViewAdmin(user.role) ? user : null;
}
