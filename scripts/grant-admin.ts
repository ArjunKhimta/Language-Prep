// Gives an existing account an admin role (DECISIONS.md §6). Run by hand:
//
//   npm run admin:grant -- you@example.com            → ADMIN (can see and edit lessons)
//   npm run admin:grant -- you@example.com viewer     → ADMIN_VIEWER (can only look)
//   npm run admin:grant -- you@example.com learner    → LEARNER (no admin panel)
//
// The account must exist already (sign up first). It reads DATABASE_URL from .env.

import { existsSync } from "node:fs";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";

if (existsSync(".env")) process.loadEnvFile(".env");

const ROLES = { admin: "ADMIN", viewer: "ADMIN_VIEWER", learner: "LEARNER" } as const;

async function main() {
  const [email, roleArg = "admin"] = process.argv.slice(2);
  const role = ROLES[roleArg.toLowerCase() as keyof typeof ROLES];
  if (!email || !role) {
    console.error("Usage: npm run admin:grant -- <email> [admin|viewer|learner]");
    process.exit(1);
  }
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  const db = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });
  try {
    const user = await db.user.findUnique({ where: { email: email.trim().toLowerCase() }, select: { id: true, isSample: true } });
    if (!user) {
      console.error("No account with that email. Sign up first, then run this again.");
      process.exit(1);
    }
    if (user.isSample) {
      console.error("That's a sample learner, which can't log in. Use your own account.");
      process.exit(1);
    }
    await db.user.update({ where: { id: user.id }, data: { role } });
    console.log(`Done: that account is now ${role}. It takes effect on its next page load.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
