import { db } from "@/lib/db";
import { jsonError, parseBody } from "@/lib/api";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { setSessionCookie } from "@/lib/auth/current-user";
import { loginSchema } from "@/lib/validation";

// Compared against when the email is unknown, so a wrong email takes as long
// as a wrong password and response times don't reveal which accounts exist.
const dummyHash = hashPassword("not-a-real-password");

export async function POST(request: Request) {
  const input = await parseBody(request, loginSchema);
  if (input instanceof Response) return input;

  const user = await db.user.findUnique({ where: { email: input.email } });
  const passwordOk = await verifyPassword(input.password, user?.passwordHash ?? (await dummyHash));
  if (!user || !passwordOk) {
    return jsonError(401, "Email or password is wrong");
  }

  const onboarded = user.courseId !== null;
  await setSessionCookie({ userId: user.id, onboarded });
  return Response.json({ user: { id: user.id, name: user.name, onboarded } });
}
