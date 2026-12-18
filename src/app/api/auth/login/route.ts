import { db } from "@/lib/db";
import { jsonError, parseBody } from "@/lib/api";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { setSessionCookie } from "@/lib/auth/current-user";
import { afterFailure, checkThrottle, clientIp, LOGIN_WINDOW_MS, lockedMessage, throttleKey } from "@/lib/auth/throttle";
import { loginSchema } from "@/lib/validation";

// Compared against when the email is unknown, so a wrong email takes as long
// as a wrong password and response times don't reveal which accounts exist.
const dummyHash = hashPassword("not-a-real-password");

export async function POST(request: Request) {
  const input = await parseBody(request, loginSchema);
  if (input instanceof Response) return input;

  // Rate limit per client IP + email (DECISIONS.md §6). Checked before the
  // password, so a locked pair can't keep guessing even with the right one.
  const now = new Date();
  const key = throttleKey(clientIp(request.headers), input.email, process.env.AUTH_SECRET ?? "");
  const throttle = await db.loginThrottle.findUnique({ where: { key }, select: { failures: true, windowStart: true } });
  const check = checkThrottle(throttle, now);
  if (check.locked) {
    return Response.json(
      { error: lockedMessage(check.retryAfterMs), code: "TOO_MANY_ATTEMPTS" },
      { status: 429, headers: { "Retry-After": String(Math.ceil(check.retryAfterMs / 1000)) } },
    );
  }

  const user = await db.user.findUnique({ where: { email: input.email } });
  const passwordOk = await verifyPassword(input.password, user?.passwordHash ?? (await dummyHash));
  if (!user || !passwordOk) {
    const next = afterFailure(throttle, now);
    await db.$transaction([
      db.loginThrottle.upsert({ where: { key }, create: { key, ...next }, update: next }),
      // Tidy up windows that have long run out.
      db.loginThrottle.deleteMany({ where: { windowStart: { lt: new Date(now.getTime() - LOGIN_WINDOW_MS) } } }),
    ]);
    return jsonError(401, "Email or password is wrong");
  }

  if (throttle) await db.loginThrottle.delete({ where: { key } }).catch(() => undefined);

  const onboarded = user.courseId !== null;
  await setSessionCookie({ userId: user.id, onboarded });
  return Response.json({ user: { id: user.id, name: user.name, onboarded } });
}
