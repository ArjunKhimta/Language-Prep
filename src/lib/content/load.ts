import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { z } from "zod";
import {
  coursesFileSchema,
  lessonFileSchema,
  unitsFileSchema,
  type CourseContent,
  type LessonContent,
  type UnitContent,
} from "./schema";

// Reads and checks everything in content/. Used by the seed and the content tests.
// Throws one error listing every problem found, with the file it's in.

export type CourseBundle = {
  course: CourseContent;
  units: UnitContent[]; // sorted by order
  lessons: LessonContent[]; // sorted by unit order, then lesson order
};

export type ContentBundle = { courses: CourseContent[]; bundles: CourseBundle[] };

export function loadContent(contentDir = path.join(process.cwd(), "content")): ContentBundle {
  const problems: string[] = [];

  function readJson<T extends z.ZodType>(file: string, schema: T): z.infer<T> | null {
    const relative = path.relative(process.cwd(), file);
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(file, "utf8"));
    } catch (error) {
      problems.push(`${relative}: ${(error as Error).message}`);
      return null;
    }
    const result = schema.safeParse(raw);
    if (!result.success) {
      for (const issue of result.error.issues) {
        problems.push(`${relative} at ${issue.path.join(".") || "(root)"}: ${issue.message}`);
      }
      return null;
    }
    return result.data;
  }

  const courses = readJson(path.join(contentDir, "courses.json"), coursesFileSchema) ?? [];
  const bundles: CourseBundle[] = [];
  const seenIds = new Map<string, string>(); // id -> where it was first used

  function claimId(id: string, where: string) {
    const first = seenIds.get(id);
    if (first) problems.push(`${where}: id "${id}" is already used in ${first}`);
    else seenIds.set(id, where);
  }

  for (const course of courses) {
    claimId(course.id, "courses.json");
    const courseDir = path.join(contentDir, course.languageCode);
    if (!existsSync(courseDir)) {
      if (course.isAvailable) problems.push(`courses.json: ${course.name} is available but ${courseDir} doesn't exist`);
      continue;
    }

    const units = readJson(path.join(courseDir, "units.json"), unitsFileSchema) ?? [];
    units.sort((a, b) => a.order - b.order);
    const unitOrder = new Map<string, number>();
    for (const unit of units) {
      claimId(unit.id, `${course.languageCode}/units.json`);
      if ([...unitOrder.values()].includes(unit.order)) {
        problems.push(`${course.languageCode}/units.json: two units have order ${unit.order}`);
      }
      unitOrder.set(unit.id, unit.order);
    }

    const lessonsDir = path.join(courseDir, "lessons");
    const lessonFiles = existsSync(lessonsDir) ? readdirSync(lessonsDir).filter((f) => f.endsWith(".json")) : [];
    const lessons: LessonContent[] = [];
    const lessonSlots = new Set<string>();
    for (const file of lessonFiles.sort()) {
      const where = `${course.languageCode}/lessons/${file}`;
      const lesson = readJson(path.join(lessonsDir, file), lessonFileSchema);
      if (!lesson) continue;
      claimId(lesson.id, where);
      for (const exercise of lesson.exercises) claimId(exercise.id, where);
      if (!unitOrder.has(lesson.unitId)) problems.push(`${where}: unit "${lesson.unitId}" isn't in units.json`);
      const slot = `${lesson.unitId}#${lesson.order}`;
      if (lessonSlots.has(slot)) problems.push(`${where}: another lesson in ${lesson.unitId} has order ${lesson.order}`);
      lessonSlots.add(slot);
      lessons.push(lesson);
    }
    lessons.sort(
      (a, b) => (unitOrder.get(a.unitId) ?? 0) - (unitOrder.get(b.unitId) ?? 0) || a.order - b.order,
    );
    for (const unit of units) {
      if (!lessons.some((lesson) => lesson.unitId === unit.id)) {
        problems.push(`${course.languageCode}/units.json: unit "${unit.id}" has no lessons`);
      }
    }
    bundles.push({ course, units, lessons });
  }

  if (problems.length > 0) {
    throw new Error(`Content has ${problems.length} problem(s):\n- ${problems.join("\n- ")}`);
  }
  return { courses, bundles };
}
