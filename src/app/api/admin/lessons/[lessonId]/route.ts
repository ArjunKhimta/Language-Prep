import { requireAdmin } from "@/lib/admin/access";
import { getAdminLesson } from "@/lib/admin/content";
import { EMPTY_STATS } from "@/lib/admin/stats";
import { saveLessonEdit } from "@/lib/admin/save";
import { jsonError, parseBody } from "@/lib/api";
import type { AdminLessonResponse } from "@/lib/api-types";
import { adminLessonSchema } from "@/lib/validation";

// One lesson in full, answers included (DECISIONS.md §5). Admins and the
// read-only demo admin only: this is the one place answers leave the server.
export async function GET(_request: Request, ctx: RouteContext<"/api/admin/lessons/[lessonId]">) {
  const user = await requireAdmin("view");
  if (user instanceof Response) return user;

  const { lessonId } = await ctx.params;
  const found = await getAdminLesson(lessonId);
  if (!found) return jsonError(404, "Lesson not found");
  const { lesson, stats } = found;

  const body: AdminLessonResponse = {
    canEdit: user.role === "ADMIN",
    lesson: {
      id: lesson.id,
      unitId: lesson.unitId,
      order: lesson.order,
      title: lesson.title,
      xpReward: lesson.xpReward,
      learn: lesson.learn,
      unitTitle: lesson.unit.title,
      completions: lesson._count.progress,
      exercises: lesson.exercises.map((e) => ({ ...e, stats: stats.get(e.id) ?? EMPTY_STATS })),
    },
  };
  return Response.json(body);
}

// Save the lesson's title and XP reward (DECISIONS.md §5, §13). Admins only.
// The Learn step is edited only in the JSON files.
export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/lessons/[lessonId]">) {
  const user = await requireAdmin("edit");
  if (user instanceof Response) return user;
  const input = await parseBody(request, adminLessonSchema);
  if (input instanceof Response) return input;

  const { lessonId } = await ctx.params;
  const outcome = await saveLessonEdit(lessonId, { kind: "lesson", title: input.title, xpReward: input.xpReward });
  if (!outcome.ok) return Response.json({ error: outcome.error, code: "INVALID_CONTENT", fieldErrors: outcome.fieldErrors }, { status: outcome.status });
  return Response.json({ lessonId });
}
