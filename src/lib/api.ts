import type { z } from "zod";
import type { User } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth/current-user";

// Small helpers shared by the API route handlers. Errors are always { error: string }.

export function jsonError(status: number, error: string): Response {
  return Response.json({ error }, { status });
}

/**
 * The logged-in user, or a 401 response. Every protected route calls this,
 * so the proxy is not the only check.
 */
export async function requireUser(): Promise<User | Response> {
  const user = await getCurrentUser();
  return user ?? jsonError(401, "Please log in");
}

/** Parses and validates a JSON body, or returns a 400 response. */
export async function parseBody<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<z.infer<T> | Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Request body must be JSON");
  }
  const result = schema.safeParse(body);
  if (!result.success) {
    return jsonError(400, result.error.issues[0]?.message ?? "Invalid request");
  }
  return result.data;
}
