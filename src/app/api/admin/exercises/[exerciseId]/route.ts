import { requireAdmin } from "@/lib/admin/access";
import { lessonIdOf, saveLessonEdit } from "@/lib/admin/save";
import { jsonError, parseBody } from "@/lib/api";
import { adminExerciseSchema } from "@/lib/validation";

// Save an exercise's prompt and data (DECISIONS.md §5, §13). Same type only.
// Checked against the whole lesson with the seed's content rules.
export async function PUT(request: Request, ctx: RouteContext<"/api/admin/exercises/[exerciseId]">) {
  const user = await requireAdmin("edit");
  if (user instanceof Response) return user;
  const input = await parseBody(request, adminExerciseSchema);
  if (input instanceof Response) return input;

  const { exerciseId } = await ctx.params;
  const lessonId = await lessonIdOf(exerciseId);
  if (!lessonId) return jsonError(404, "Exercise not found");

  const outcome = await saveLessonEdit(lessonId, { kind: "exercise", exerciseId, prompt: input.prompt, data: input.data });
  if (!outcome.ok) return Response.json({ error: outcome.error, code: "INVALID_CONTENT", fieldErrors: outcome.fieldErrors }, { status: outcome.status });
  return Response.json({ exerciseId });
}
