import { parseBody, requireUser } from "@/lib/api";
import { requestHint } from "@/lib/hints-db";
import { hintSchema } from "@/lib/validation";

// Show a hint for a fill-in-the-blank or word-bank exercise (DECISIONS.md §5).
// The first letter or first word, from the server; it cancels the perfect bonus.
export async function POST(request: Request, ctx: RouteContext<"/api/attempts/[attemptId]/hint">) {
  const user = await requireUser();
  if (user instanceof Response) return user;

  const input = await parseBody(request, hintSchema);
  if (input instanceof Response) return input;

  const { attemptId } = await ctx.params;
  const outcome = await requestHint(user.id, attemptId, input.exerciseId);
  return Response.json(outcome.body, { status: outcome.ok ? 200 : outcome.status });
}
