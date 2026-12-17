// Seeds courses and the demo account. Run by hand with `npm run db:seed`;
// it is never part of the build or deploy. Re-running it resets the demo account.
//
// M1: courses and the demo user. Lesson content (M2), the demo's progress and
// streak (M4) and its review items (M5) are added in later milestones.

import { existsSync } from "node:fs";
import { PrismaNeon } from "@prisma/adapter-neon";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";

if (existsSync(".env")) process.loadEnvFile(".env");

const DEMO_EMAIL = "demo@langprep.app";
const DEMO_PASSWORD = "GermanDemo123";

const COURSES = [
  { id: "de", languageCode: "de", name: "German", isAvailable: true },
  { id: "es", languageCode: "es", name: "Spanish", isAvailable: false },
  { id: "fr", languageCode: "fr", name: "French", isAvailable: false },
];

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  const db = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });

  try {
    for (const course of COURSES) {
      await db.course.upsert({ where: { id: course.id }, create: course, update: course });
    }
    console.log(`Courses: ${COURSES.map((c) => c.name).join(", ")}`);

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
