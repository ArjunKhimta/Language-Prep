// Seeds courses, lesson content and the demo account. Run by hand with
// `npm run db:seed`; it is never part of the build or deploy.
//
// - Content comes from content/ (checked by src/lib/content/schema.ts) and is
//   matched by id, so progress and review rows keep pointing at the same rows.
// - Content removed from the JSON is deleted, along with users' review items
//   and attempt answers for it.
// - Re-running it resets the demo account, with its history relative to today
//   (see seedDemoAccount), including two review items due now.
// - It also resets the leaderboard's sample learners (see seedSampleLearners)
//   and the read-only demo admin (see seedDemoAdmin).

import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { PrismaNeon } from "@prisma/adapter-neon";
import bcrypt from "bcryptjs";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";
import { loadContent, type CourseBundle } from "../src/lib/content/load";
import { MAX_HEARTS } from "../src/lib/game/hearts";
import { weekRange } from "../src/lib/game/leaderboard";
import { addDays, atLocalTime, localDate, toDbDate } from "../src/lib/game/time";
import { accuracy, lessonXp } from "../src/lib/game/xp";

if (existsSync(".env")) process.loadEnvFile(".env");

const DEMO_EMAIL = "demo@langprep.app";
const DEMO_PASSWORD = "GermanDemo123";
const DEMO_ADMIN_EMAIL = "admin@langprep.app";
const DEMO_ADMIN_PASSWORD = "AdminDemo123";

// The demo's two wrong answers in Lesson 1, which make its two review items.
// The seed fails if these exercises are no longer in the content.
const DEMO_MISTAKES = [
  { exerciseId: "de-u1-l1-e4", answer: "kommen" }, // Woher ___ du? (kommst)
  { exerciseId: "de-u1-l1-e2", answer: "Hello" }, // What does “Tschüss” mean? (Bye)
];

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
    const data = {
      unitId: lesson.unitId,
      order: lesson.order,
      title: lesson.title,
      xpReward: lesson.xpReward,
      learn: lesson.learn as Prisma.InputJsonValue,
    };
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

/**
 * The demo account (DECISIONS.md §6), with dates relative to the day the seed
 * runs, in the time zone of the machine running it:
 * - Lesson 1 completed yesterday at 18:00 (all but its two mistakes right),
 *   Lesson 2 completed just now (all right), so Lesson 3 is unlocked and the
 *   streak is 2.
 * - Lesson 1's two mistakes are in the review queue, box 1, due now.
 * - Daily goal 30 with 24 XP today (Lesson 2's 9 + 10 + 5), so one more lesson reaches it.
 * - 4 hearts with the refill timer running, so "next heart in …" shows.
 * Re-running it deletes the demo's progress and starts again.
 */
async function seedDemoAccount(db: PrismaClient): Promise<{ weekXp: number; timeZone: string; today: string }> {
  const now = new Date();
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const today = localDate(now, timeZone);
  const yesterday = addDays(today, -1);

  const [first, second] = await db.lesson.findMany({
    where: { unit: { courseId: "de" } },
    orderBy: [{ unit: { order: "asc" } }, { order: "asc" }],
    take: 2,
    select: { id: true, title: true, xpReward: true, _count: { select: { exercises: true } } },
  });
  if (!first || !second) throw new Error("The demo needs at least two German lessons");

  const history = [
    { lesson: first, correct: first._count.exercises - DEMO_MISTAKES.length, finishedAt: atLocalTime(yesterday, 18, timeZone), date: yesterday },
    { lesson: second, correct: second._count.exercises, finishedAt: now, date: today },
  ].map((entry) => {
    const total = entry.lesson._count.exercises;
    const xp = lessonXp({ correctCount: entry.correct, totalCount: total, xpReward: entry.lesson.xpReward }).total;
    return { ...entry, total, xp, accuracy: accuracy(entry.correct, total) };
  });
  const totalXp = history.reduce((sum, entry) => sum + entry.xp, 0);

  const demo = {
    name: "Demo Learner",
    passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10),
    courseId: "de",
    dailyXpGoal: 30,
    timeZone,
    totalXp,
    hearts: MAX_HEARTS - 1,
    heartsUpdatedAt: new Date(now.getTime() - 60 * 60 * 1000), // next heart in 3 hours
    currentStreak: 2,
    longestStreak: 2,
    lastActiveDate: toDbDate(today),
  };

  await db.$transaction(
    async (tx) => {
      // Upsert by email keeps the same user id, so an open demo session stays valid.
      const user = await tx.user.upsert({
        where: { email: DEMO_EMAIL },
        create: { email: DEMO_EMAIL, ...demo },
        update: demo,
        select: { id: true },
      });
      const userId = user.id;

      await tx.lessonAttempt.deleteMany({ where: { userId } }); // cascades to AttemptAnswer
      await tx.lessonProgress.deleteMany({ where: { userId } });
      await tx.dailyActivity.deleteMany({ where: { userId } });
      await tx.reviewItem.deleteMany({ where: { userId } });

      for (const entry of history) {
        await tx.lessonAttempt.create({
          data: {
            userId,
            lessonId: entry.lesson.id,
            status: "COMPLETED",
            startedAt: new Date(entry.finishedAt.getTime() - 4 * 60 * 1000),
            finishedAt: entry.finishedAt,
            correctCount: entry.correct,
            totalCount: entry.total,
            xpEarned: entry.xp,
          },
        });
        await tx.lessonProgress.create({
          data: {
            userId,
            lessonId: entry.lesson.id,
            completedAt: entry.finishedAt,
            bestAccuracy: entry.accuracy,
            timesCompleted: 1,
          },
        });
        await tx.dailyActivity.create({
          data: { userId, date: toDbDate(entry.date), xpEarned: entry.xp, lessonsCompleted: 1 },
        });
      }

      // Lesson 1's mistakes, put in the queue when it was played yesterday and due now.
      for (const mistake of DEMO_MISTAKES) {
        await tx.reviewItem.create({
          data: { userId, exerciseId: mistake.exerciseId, box: 1, dueAt: history[0].finishedAt, timesWrong: 1, lastWrongAnswer: mistake.answer },
        });
      }
    },
    { maxWait: 20_000, timeout: 60_000 },
  );

  console.log(`Demo account: ${DEMO_EMAIL} (time zone ${timeZone}, today ${today})`);
  for (const entry of history) {
    console.log(`  ${entry.date}: “${entry.lesson.title}” ${entry.correct}/${entry.total}, ${entry.xp} XP`);
  }
  console.log(`  streak 2, ${totalXp} XP total, ${history[1].xp}/${demo.dailyXpGoal} XP today, ${demo.hearts} hearts`);
  console.log(`  ${DEMO_MISTAKES.length} review items due now: ${DEMO_MISTAKES.map((m) => m.exerciseId).join(", ")}`);

  const { start } = weekRange(today);
  const weekXp = history.filter((entry) => entry.date >= start).reduce((sum, entry) => sum + entry.xp, 0);
  return { weekXp, timeZone, today };
}

// The leaderboard's sample learners (DECISIONS.md §13), so the demo isn't alone
// on the board. Their weekly XP is set around the demo's: 3 above (the nearest
// only a few XP ahead, so one more lesson passes it) and 3 below, which puts the
// demo 4th. The XP is fixed when the seed runs, so they drop off the board when
// a new week starts (README, known limitations).
const SAMPLE_LEARNERS = [
  { name: "Lena", offset: 55 },
  { name: "Jonas", offset: 28 },
  { name: "Mia", offset: 6 },
  { name: "Felix", offset: -6 },
  { name: "Aisha", offset: -13 },
  { name: "Tomás", offset: -19 },
];

async function seedSampleLearners(db: PrismaClient, demo: { weekXp: number; timeZone: string; today: string }) {
  const { start } = weekRange(demo.today);
  const days: string[] = [];
  for (let day = start; day <= demo.today; day = addDays(day, 1)) days.push(day);

  for (const [index, sample] of SAMPLE_LEARNERS.entries()) {
    const weekXp = Math.max(1, demo.weekXp + sample.offset);
    // Spread over this week's days so far, most recent first, at least 4 XP a day.
    const activeDays = days.slice(-Math.max(1, Math.min(days.length, Math.floor(weekXp / 4), 4 - (index % 3))));
    const perDay = activeDays.map((_, i) => Math.floor(weekXp / activeDays.length) + (i < weekXp % activeDays.length ? 1 : 0));

    const data = {
      name: sample.name,
      // A random password nobody knows, thrown away at once: sample learners can't log in.
      passwordHash: await bcrypt.hash(randomBytes(32).toString("base64"), 10),
      courseId: "de",
      dailyXpGoal: 20,
      timeZone: demo.timeZone,
      totalXp: weekXp,
      isSample: true,
      lastActiveDate: toDbDate(activeDays[activeDays.length - 1]),
    };
    const email = `sample+${sample.name.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase()}@langprep.app`;

    await db.$transaction(async (tx) => {
      const user = await tx.user.upsert({ where: { email }, create: { email, ...data }, update: data, select: { id: true } });
      await tx.dailyActivity.deleteMany({ where: { userId: user.id } });
      await tx.dailyActivity.createMany({
        data: activeDays.map((day, i) => ({ userId: user.id, date: toDbDate(day), xpEarned: perDay[i], lessonsCompleted: 1 })),
      });
    });
  }
  console.log(
    `Sample learners this week (demo has ${demo.weekXp} XP): ${SAMPLE_LEARNERS.map((s) => `${s.name} ${Math.max(1, demo.weekXp + s.offset)}`).join(", ")}`,
  );
}

/**
 * The read-only demo admin (DECISIONS.md §6): its login is public in the
 * README, so it can open the admin panel and see everything, but not save.
 * Real admins are granted by hand with `npm run admin:grant`.
 */
async function seedDemoAdmin(db: PrismaClient, timeZone: string) {
  const data = {
    name: "Demo Admin",
    passwordHash: await bcrypt.hash(DEMO_ADMIN_PASSWORD, 10),
    role: "ADMIN_VIEWER" as const,
    courseId: "de",
    dailyXpGoal: 20,
    timeZone,
    totalXp: 0,
    hearts: MAX_HEARTS,
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: null,
  };
  await db.$transaction(async (tx) => {
    const user = await tx.user.upsert({ where: { email: DEMO_ADMIN_EMAIL }, create: { email: DEMO_ADMIN_EMAIL, ...data }, update: data, select: { id: true } });
    await tx.lessonAttempt.deleteMany({ where: { userId: user.id } });
    await tx.lessonProgress.deleteMany({ where: { userId: user.id } });
    await tx.dailyActivity.deleteMany({ where: { userId: user.id } });
    await tx.reviewItem.deleteMany({ where: { userId: user.id } });
  });
  console.log(`Demo admin (read-only): ${DEMO_ADMIN_EMAIL}`);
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

    const demo = await seedDemoAccount(db);
    await seedSampleLearners(db, demo);
    await seedDemoAdmin(db, demo.timeZone);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
