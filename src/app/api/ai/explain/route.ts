import { explainMistake } from "@/lib/ai/explain";
import { generateExplanation } from "@/lib/ai/gemini";
import { dbExplainStore } from "@/lib/ai/store";
import { parseBody, requireUser } from "@/lib/api";
import { explainSchema } from "@/lib/validation";

// Explain why an answer was wrong (DECISIONS.md §5, §11). Only for exercises in
// the user's review queue and answers that really are wrong. Served from the
// cache when possible; at most 20 new Gemini calls per user per day.
export async function POST(request: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;

  const input = await parseBody(request, explainSchema);
  if (input instanceof Response) return input;

  const outcome = await explainMistake(user, input, { store: dbExplainStore, generate: generateExplanation });
  return Response.json(outcome.body, { status: outcome.ok ? 200 : outcome.status });
}
