import { parseBody, requireUser } from "@/lib/api";
import { submitAnswer } from "@/lib/attempts";
import { answerSchema } from "@/lib/validation";

// Check one answer (DECISIONS.md §5 and §7). Wrong answers cost a heart and go
// into the review queue. Sending an answer again returns the first result.
export async function POST(request: Request, ctx: RouteContext<"/api/attempts/[attemptId]/answers">) {
  const user = await requireUser();
  if (user instanceof Response) return user;

  const input = await parseBody(request, answerSchema);
  if (input instanceof Response) return input;

  const { attemptId } = await ctx.params;
  const outcome = await submitAnswer(user.id, attemptId, input);
  return Response.json(outcome.body, { status: outcome.ok ? 200 : outcome.status });
}
