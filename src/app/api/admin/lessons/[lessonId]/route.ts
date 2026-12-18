import { requireAdmin } from "@/lib/admin/access";
import { getAdminLesson } from "@/lib/admin/content";
import { EMPTY_STATS } from "@/lib/admin/stats";
import { jsonError } from "@/lib/api";
import type { AdminLessonResponse } from "@/lib/api-types";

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
