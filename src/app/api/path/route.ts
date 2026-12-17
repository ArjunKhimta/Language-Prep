import { jsonError, requireUser } from "@/lib/api";
import { getPath } from "@/lib/path";

export async function GET() {
  const user = await requireUser();
  if (user instanceof Response) return user;
  if (!user.courseId) return jsonError(409, "Finish onboarding first");

  const path = await getPath({ id: user.id, courseId: user.courseId });
  if (!path) return jsonError(404, "Course not found");
  return Response.json(path);
}
