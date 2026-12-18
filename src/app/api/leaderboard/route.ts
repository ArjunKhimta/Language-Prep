import { requireUser } from "@/lib/api";
import type { LeaderboardResponse } from "@/lib/api-types";
import { getLeaderboard } from "@/lib/leaderboard";

// This week's leaderboard (DECISIONS.md §5, §13): the top 10 by XP, with first
// names only, plus your own place.
export async function GET() {
  const user = await requireUser();
  if (user instanceof Response) return user;

  const board = await getLeaderboard(user);
  const body: LeaderboardResponse = {
    weekStart: board.weekStart,
    weekEnd: board.weekEnd,
    entries: board.entries,
    you: board.you,
  };
  return Response.json(body);
}
