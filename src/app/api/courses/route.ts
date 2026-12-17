import { db } from "@/lib/db";
import { requireUser } from "@/lib/api";

export async function GET() {
  const user = await requireUser();
  if (user instanceof Response) return user;

  const courses = await db.course.findMany({
    select: { id: true, name: true, languageCode: true, isAvailable: true },
    orderBy: [{ isAvailable: "desc" }, { name: "asc" }],
  });
  return Response.json({ courses });
}
