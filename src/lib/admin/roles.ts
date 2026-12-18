// Admin roles (DECISIONS.md §6). Pure functions, no database.
// ADMIN can see and edit lesson content; ADMIN_VIEWER, the public demo admin,
// can see everything an admin sees (answers included) but not save.

export type Role = "LEARNER" | "ADMIN" | "ADMIN_VIEWER";

export const ROLES: readonly Role[] = ["LEARNER", "ADMIN", "ADMIN_VIEWER"];

export const VIEWER_CANT_SAVE = "The demo admin can look but not save.";

export function canViewAdmin(role: Role): boolean {
  return role === "ADMIN" || role === "ADMIN_VIEWER";
}

export function canEditContent(role: Role): boolean {
  return role === "ADMIN";
}
