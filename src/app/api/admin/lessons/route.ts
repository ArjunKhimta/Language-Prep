import { requireAdmin } from "@/lib/admin/access";
import { getAdminOverview } from "@/lib/admin/content";
import { EMPTY_STATS, mostMissed } from "@/lib/admin/stats";
import type { AdminOverviewResponse } from "@/lib/api-types";

// Admin overview (DECISIONS.md §5): every unit and lesson, with completions and
// how each exercise is doing. Admins and the read-only demo admin.
export async function GET() {
  const user = await requireAdmin("view");
  if (user instanceof Response) return user;

  const { courses, stats } = await getAdminOverview();
  const exercises = courses.flatMap((c) => c.units.flatMap((u) => u.lessons.flatMap((l) => l.exercises)));
  const body: AdminOverviewResponse = {
    canEdit: user.role === "ADMIN",
    courses: courses.map((course) => ({
      id: course.id,
      name: course.name,
      units: course.units.map((unit) => ({
        id: unit.id,
        order: unit.order,
        title: unit.title,
        lessons: unit.lessons.map((lesson) => ({
          id: lesson.id,
          order: lesson.order,
          title: lesson.title,
          xpReward: lesson.xpReward,
          completions: lesson._count.progress,
          exercises: lesson.exercises.map((e) => ({ id: e.id, type: e.type, prompt: e.prompt, stats: stats.get(e.id) ?? EMPTY_STATS })),
        })),
      })),
    })),
    mostMissed: mostMissed(exercises, stats).map(({ exercise, stats: s }) => ({ id: exercise.id, prompt: exercise.prompt, type: exercise.type, stats: s })),
  };
  return Response.json(body);
}
