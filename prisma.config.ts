import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// Prisma 7 doesn't load .env by itself. Locally we read it with Node's built-in
// loader; on Vercel the variables come from the project settings instead.
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  // Migrations use Neon's direct (unpooled) connection. The app itself
  // connects through DATABASE_URL in src/lib/db.ts.
  datasource: {
    url: process.env.DIRECT_URL,
  },
});
