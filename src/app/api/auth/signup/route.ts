import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { jsonError, parseBody } from "@/lib/api";
import { hashPassword } from "@/lib/auth/password";
import { setSessionCookie } from "@/lib/auth/current-user";
import { signupSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const input = await parseBody(request, signupSchema);
  if (input instanceof Response) return input;

  const existing = await db.user.findUnique({ where: { email: input.email }, select: { id: true } });
  if (existing) return jsonError(409, "An account with this email already exists");

  try {
    const user = await db.user.create({
      data: {
        email: input.email,
        name: input.name,
        passwordHash: await hashPassword(input.password),
      },
    });
    await setSessionCookie({ userId: user.id, onboarded: false });
    return Response.json({ user: { id: user.id, name: user.name, onboarded: false } }, { status: 201 });
  } catch (error) {
    // Two sign-ups with the same email at the same moment.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return jsonError(409, "An account with this email already exists");
    }
    throw error;
  }
}
