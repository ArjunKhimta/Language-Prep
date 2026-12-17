import { requireUser } from "@/lib/api";
import { completeAttempt } from "@/lib/attempts";

// Finish a lesson (DECISIONS.md §5 and §8): XP, accuracy and progress.
// M4 adds the streak and daily goal.
export async function POST(_request: Request, ctx: RouteContext<"/api/attempts/[attemptId]/complete">) {
  const user = await requireUser();
  if (user instanceof Response) return user;

  const { attemptId } = await ctx.params;
  const outcome = await completeAttempt(user.id, attemptId);
  return Response.json(outcome.body, { status: outcome.ok ? 200 : outcome.status });
}
