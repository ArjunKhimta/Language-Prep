import { requireUser } from "@/lib/api";
import type { ReviewListResponse } from "@/lib/api-types";
import { MAX_HEARTS } from "@/lib/game/hearts";
import { refreshHearts } from "@/lib/hearts-db";
import { getDueReview } from "@/lib/review";

// Review items that are due (DECISIONS.md §5, §9), as exercises without their
// answers. Open at any number of hearts, including 0.
export async function GET() {
  const user = await requireUser();
  if (user instanceof Response) return user;

  const [{ items, dueCount }, hearts] = await Promise.all([getDueReview(user.id), refreshHearts(user)]);
  const body: ReviewListResponse = {
    items,
    dueCount,
    hearts: { current: hearts.hearts, max: MAX_HEARTS, nextHeartAt: hearts.nextHeartAt?.toISOString() ?? null },
  };
  return Response.json(body);
}
