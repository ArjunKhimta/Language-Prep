import { requireAdmin } from "@/lib/admin/access";
import { getAdminLesson } from "@/lib/admin/content";
import { lessonToContent } from "@/lib/admin/export";
import { jsonError } from "@/lib/api";

// The lesson as it is in the database, as a content JSON file (DECISIONS.md §4,
// §5), to save over its file in content/de/lessons/ and commit. The JSON files
// stay the source of truth: re-running the seed loads them again.
export async function GET(_request: Request, ctx: RouteContext<"/api/admin/lessons/[lessonId]/export">) {
  const user = await requireAdmin("view");
  if (user instanceof Response) return user;

  const { lessonId } = await ctx.params;
  const found = await getAdminLesson(lessonId);
  if (!found) return jsonError(404, "Lesson not found");

  const file = `${JSON.stringify(lessonToContent(found.lesson), null, 2)}\n`;
  return new Response(file, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${found.lesson.id}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
