import { parseBody, requireUser } from "@/lib/api";
import { submitReviewAnswer } from "@/lib/review";
import { reviewAnswerSchema } from "@/lib/validation";

// Check a review answer and move the item between boxes (DECISIONS.md §5, §9).
// Never costs a heart; a correct answer earns 1 XP and gives back 1 heart.
export async function POST(request: Request, ctx: RouteContext<"/api/review/[reviewItemId]/answer">) {
  const user = await requireUser();
  if (user instanceof Response) return user;

  const input = await parseBody(request, reviewAnswerSchema);
  if (input instanceof Response) return input;

  const { reviewItemId } = await ctx.params;
  const outcome = await submitReviewAnswer(user.id, reviewItemId, input);
  return Response.json(outcome.body, { status: outcome.ok ? 200 : outcome.status });
}
