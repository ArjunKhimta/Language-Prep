# Language Prep Web App

A gamified, bite-sized language-learning website with Duolingo-style mechanics, for one language pair. This is a 48-hour internship assignment. It is graded on a public GitHub repo, a live URL, the complete AI chat history in ai-chat-history/, and the README.

The full brief and my architecture decisions are imported below. DECISIONS.md is the source of truth for the stack, data model, API, auth and game rules.

@ASSIGNMENT.md
@DECISIONS.md

## Ground rules

- The architecture is mine. Do not change the stack, data model, API shape, auth approach or hosting without asking me first and waiting for my answer. If something in DECISIONS.md won't work, stop, explain the problem and the options, and let me choose.
- Work on one milestone at a time (list below). Before writing code for a milestone, show me a plan: files to add or change, data shapes, and the endpoints involved. Wait for my OK.
- Lesson content lives in data (database or JSON seed files). No lesson text, answers or word lists inside UI components.
- Mobile-first: every screen must work at 375px wide with tap targets big enough for a thumb, and also on desktop.
- Secrets live only in .env, which is never committed. Never read, print or log .env. Add every new variable name to .env.example with a placeholder value.
- The AI API key is used only on the server. The browser never sees it.
- Keep changes small and focused. Don't add a dependency without saying why.
- Don't commit, push or deploy unless I ask.
- Before calling a milestone done: run the build, lint and tests; list each acceptance criterion it covers and how you checked it; tell me how to check it by hand.
- Keep README.md up to date: setup steps, environment variables, test login and known limitations.
- Spacing follows an 8-point scale (tokens in `src/app/globals.css`). Every padding, margin, gap and space-* is 8, 16, 24, 32, 40, 48 or 64 px (Tailwind steps 2, 4, 6, 8, 10, 12, 16). 4 px (step 1) only for tiny spots: icon-to-label gaps and padding inside badges, never margins. No arbitrary spacing values unless they're multiples of 8 px. Tap targets stay at least 48 px (`min-h-12`), and body text is 16 px on a 24 px line. Page gutters are `px-4 sm:px-6`; cards use `p-6`. `tests/spacing.test.ts` fails on anything off the scale.

## Acceptance criteria

### 1. Login and onboarding
- [x] Sign up, log in and log out work. A logged-out user can't reach app pages or user data APIs.
- [x] First login leads to onboarding: pick a target language and a daily XP goal, saved to the user.
- [x] Returning users skip onboarding.
- [x] A seeded test account exists, with its login in README.md.

### 2. Learning path
- [x] The path shows units, lessons and exercises, rendered from data.
- [x] Each lesson stays locked until the previous one is completed, and the server enforces this too: a locked lesson can't be started through a URL or the API.
- [x] At least 3 lessons of real content.

### 3. Exercise types
- [x] At least 3 exercise types, each rendered from its own data.

### 4. Lesson flow
- [x] Instant feedback after each answer: correct or incorrect, and the right answer when wrong.
- [x] A progress bar through the lesson.
- [x] A results screen with XP earned and accuracy.

### 5. Game mechanics
- [x] XP total.
- [x] Daily streak worked out in the user's own time zone, following the rules in DECISIONS.md.
- [x] Hearts: lost and refilled following the rules in DECISIONS.md, including what happens at zero.
- [x] Daily goal progress shown, and marked as met when today's XP reaches the goal.

### 6. Review queue
- [x] Wrong answers are added to the user's review queue.
- [x] The learner can practise the queue, and items leave it following the rule in DECISIONS.md.

### 7. Content as data
- [x] All lesson content comes from the database or JSON files, none from UI code.

### 8. Responsive
- [x] Every screen works in a phone browser at 375px wide and on desktop.

### 9. AI feature
- [x] The AI feature described in DECISIONS.md works on the live site.
- [x] If the AI API fails or hits a rate limit, the user sees a clear message and the rest of the app keeps working.

### Submission
- [x] Deployed on a free host, with the live URL in README.md.
- [x] README.md covers running locally, environment variables, the test login and known limitations.
- [ ] ai-chat-history/ holds every Claude Code session, unedited.

## Milestones

- [x] M1: Scaffold, auth, onboarding, first deploy
- [x] M2: Lesson content as data, learning path with unlocking
- [x] M3: Lesson player with exercise types, instant feedback, progress bar and results screen
- [x] M4: XP, streak, hearts and daily goal
- [x] M5: Review queue
- [x] M6: AI feature
- [ ] M7: Mobile polish, README and final checks

## Commands

- Install: `npm install` (also runs `prisma generate`)
- Dev server: `npm run dev`
- Tests: `npm test` (Vitest; `npm run test:watch` to watch)
- Lint: `npm run lint`
- Build: `npm run build` (`prisma generate && next build`)
- Database migrations: `npm run db:migrate` (create and apply in development), `npm run db:deploy` (apply existing ones, e.g. to production)
- Seed database: `npm run db:seed` (by hand only, never on deploy; resets the demo account)
- Admin role: `npm run admin:grant -- <email> [admin|viewer|learner]` (by hand, like the seed)

## Project structure

- `prisma/schema.prisma`: the data model (DECISIONS.md §3). `prisma/migrations/`: SQL migrations. `prisma/seed.ts`: courses, lesson content and the demo account.
- `prisma.config.ts`: Prisma 7 config. Migrations use `DIRECT_URL`; the app uses `DATABASE_URL` via the Neon adapter.
- `content/de/`: lesson content as JSON (from M2).
- `src/proxy.ts`: auth gate (Next.js 16's renamed middleware). Checks the session token only; redirects pages and returns 401 for APIs.
- `src/app/(auth)/`: login and signup pages. `src/app/onboarding/`: onboarding. `src/app/(app)/`: pages for logged-in, onboarded users.
- `src/app/api/`: API route handlers, one folder per endpoint in DECISIONS.md §5.
- `src/lib/db.ts`: the Prisma client. `src/lib/auth/`: password hashing, session token, current user. `src/lib/api.ts`: shared route helpers. `src/lib/validation.ts`: zod request schemas.
- `src/lib/game/`: pure game logic (unlocking, hearts, streak, XP, matching, review) with no database access, unit-tested (from M2).
- `src/components/`: React components. `src/generated/prisma/`: generated Prisma client (not committed).
- `tests/`: Vitest unit tests.

Next.js 16.5 runs with Cache Components on: any server component that reads cookies or the database must sit inside `<Suspense>` (or call `connection()` inside one). Its own docs are in `node_modules/next/dist/docs/`.
