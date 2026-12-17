// Seeds courses, lesson content and the demo account. Run by hand with
// `npm run db:seed`; it is never part of the build or deploy.
//
// - Content comes from content/ (checked by src/lib/content/schema.ts) and is
//   matched by id, so progress and review rows keep pointing at the same rows.
// - Content removed from the JSON is deleted, along with users' review items
//   and attempt answers for it.
// - Re-running it resets the demo account. Its progress and streak (M4) and
//   review items (M5) are added in later milestones.

import { existsSync } from "node:fs";
import { PrismaNeon } from "@prisma/adapter-neon";
import bcrypt from "bcryptjs";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";
import { loadContent, type CourseBundle } from "../src/lib/content/load";

if (existsSync(".env")) process.loadEnvFile(".env");

const DEMO_EMAIL = "demo@langprep.app";
const DEMO_PASSWORD = "GermanDemo123";

type Tx = Prisma.TransactionClient;

async function seedCourseContent(tx: Tx, { course, units, lessons }: CourseBundle) {
  const unitIds = units.map((u) => u.id);
  const lessonIds = lessons.map((l) => l.id);
  const exerciseIds = lessons.flatMap((l) => l.exercises.map((e) => e.id));

  // 1. Delete content that is no longer in the JSON (cascades to user rows for it).
  const removed = {
    exercises: await tx.exercise.deleteMany({
      where: { lesson: { unit: { courseId: course.id } }, id: { notIn: exerciseIds } },
    }),
    lessons: await tx.lesson.deleteMany({ where: { unit: { courseId: course.id }, id: { notIn: lessonIds } } }),
    units: await tx.unit.deleteMany({ where: { courseId: course.id, id: { notIn: unitIds } } }),
  };

  // 2. Move existing rows to temporary negative positions, so re-ordering content
  //    can't hit the unique (parent, order) constraints halfway through.
  await tx.$executeRaw`UPDATE "Exercise" SET "order" = -"order" WHERE "lessonId" IN (SELECT l."id" FROM "Lesson" l JOIN "Unit" u ON u."id" = l."unitId" WHERE u."courseId" = ${course.id})`;
  await tx.$executeRaw`UPDATE "Lesson" SET "order" = -"order" WHERE "unitId" IN (SELECT "id" FROM "Unit" WHERE "courseId" = ${course.id})`;
  await tx.$executeRaw`UPDATE "Unit" SET "order" = -"order" WHERE "courseId" = ${course.id}`;

  // 3. Insert or update everything from the JSON.
  for (const unit of units) {
    const data = { courseId: course.id, order: unit.order, title: unit.title };
    await tx.unit.upsert({ where: { id: unit.id }, create: { id: unit.id, ...data }, update: data });
  }
  for (const lesson of lessons) {
    const data = { unitId: lesson.unitId, order: lesson.order, title: lesson.title, xpReward: lesson.xpReward };
    await tx.lesson.upsert({ where: { id: lesson.id }, create: { id: lesson.id, ...data }, update: data });
    for (const [index, exercise] of lesson.exercises.entries()) {
      const exerciseData = {
        lessonId: lesson.id,
        order: index + 1,
        type: exercise.type,
        prompt: exercise.prompt,
        data: exercise.data as Prisma.InputJsonValue,
      };
      await tx.exercise.upsert({
        where: { id: exercise.id },
        create: { id: exercise.id, ...exerciseData },
        update: exerciseData,
      });
    }
  }

  console.log(
    `${course.name}: ${units.length} units, ${lessons.length} lessons, ${exerciseIds.length} exercises` +
      ` (removed ${removed.units.count} units, ${removed.lessons.count} lessons, ${removed.exercises.count} exercises)`,
  );
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  const db = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });

  // Check every content file before touching the database.
  const content = loadContent();

  try {
    await db.$transaction(
      async (tx) => {
        for (const course of content.courses) {
          await tx.course.upsert({ where: { id: course.id }, create: course, update: course });
        }
        console.log(`Courses: ${content.courses.map((c) => c.name).join(", ")}`);
        for (const bundle of content.bundles) {
          await seedCourseContent(tx, bundle);
        }
      },
      // Neon can be far away; allow the whole content load to run in one transaction.
      { maxWait: 20_000, timeout: 120_000 },
    );

    // The demo user's "today" is worked out in the time zone of the machine
    // running the seed (DECISIONS.md §6).
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const demo = {
      name: "Demo Learner",
      passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10),
      courseId: "de",
      dailyXpGoal: 20,
      timeZone,
      totalXp: 0,
      hearts: 5,
      heartsUpdatedAt: new Date(),
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: null,
    };
    // Upsert by email keeps the same user id, so an open demo session stays valid.
    await db.user.upsert({
      where: { email: DEMO_EMAIL },
      create: { email: DEMO_EMAIL, ...demo },
      update: demo,
    });
    console.log(`Demo account: ${DEMO_EMAIL} (time zone ${timeZone})`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
