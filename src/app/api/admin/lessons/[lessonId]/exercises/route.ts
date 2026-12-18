import { requireAdmin } from "@/lib/admin/access";
import { saveLessonEdit } from "@/lib/admin/save";
import { parseBody } from "@/lib/api";
import { adminNewExerciseSchema } from "@/lib/validation";

// Add an exercise to the end of a lesson (DECISIONS.md §5, §13). Checked
// against the whole lesson with the seed's content rules.
export async function POST(request: Request, ctx: RouteContext<"/api/admin/lessons/[lessonId]/exercises">) {
  const user = await requireAdmin("edit");
  if (user instanceof Response) return user;
  const input = await parseBody(request, adminNewExerciseSchema);
  if (input instanceof Response) return input;

  const { lessonId } = await ctx.params;
  const outcome = await saveLessonEdit(lessonId, { kind: "add", type: input.type, prompt: input.prompt, data: input.data });
  if (!outcome.ok) return Response.json({ error: outcome.error, code: "INVALID_CONTENT", fieldErrors: outcome.fieldErrors }, { status: outcome.status });
  return Response.json({ exerciseId: outcome.exerciseId }, { status: 201 });
}
