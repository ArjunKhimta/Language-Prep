# Language Prep

Live site: https://language-prep.vercel.app
Language pair: English → German

Bite-sized German lessons with a learning path, a Learn step before each lesson, XP, a daily streak, hearts, a daily goal, a review queue and an AI "Explain my mistake" button. Built for phones first (375 px and up) and works on desktop. The architecture is described in [DECISIONS.md](DECISIONS.md).

**Tech stack:** Next.js 16 (App Router, TypeScript) with Tailwind CSS 4, API routes in the same project, Postgres on Neon through Prisma 7, hosted on Vercel. Own email and password auth (bcrypt, signed httpOnly session cookie). Gemini (`gemini-3.5-flash-lite`) for "Explain my mistake", called only from the server. Vitest for tests.

## Features

- Sign up, log in and log out with email and password. Pages and APIs are closed to logged-out users. Logins are rate limited: after 10 failed tries in 15 minutes from the same IP for the same email, the form says "Too many attempts. Try again in X min." It's keyed on IP + email, so nobody can lock the public demo account for everyone.
- Onboarding on first login: pick a course (German; Spanish and French are shown as "coming soon") and a daily XP goal. Your time zone is saved from the browser. Returning users skip onboarding.
- A learning path of 2 units and 5 lessons (45 exercises), loaded from JSON files in `content/de/`. Each lesson card shows its exercise count and types.
- Lessons unlock one at a time. The server enforces it: a locked lesson can't be started from its URL or through the API, and neither can any lesson when you have 0 hearts.
- A **Learn step** before each lesson's exercises, from the lesson's data (under a minute):
  - 3–5 flip cards with the lesson's new words: German first (nouns with a clear der/die/das chip), tap to see the English and any plural, and a speaker button that reads it in German;
  - one grammar tip card with an example (for example *mein* vs *meine*);
  - a quick check matching 3 German words to their English before the exercises start.

  It shows automatically the first time through a lesson; replays have a "Skip to exercises" button. It gives no XP and costs no hearts. The cards only use words from that lesson's exercises (checked by the seed and the tests).
- A **Hint** button on fill-in-the-blank and word-bank exercises shows the first letter or the first word. It comes from the server, and using one means no +5 perfect bonus for that lesson (the button says so).
- A full-screen lesson player with five exercise types: multiple choice, build a sentence from a word bank, fill in the blank, listening (read aloud by the browser's German voice, with a slow option), and speaking.
- **Speaking**, at the end of each lesson: say a German sentence aloud (its English meaning is shown under it, and a speaker button reads it first). The browser's speech recognition listens, you see "We heard: …" and can say it again as often as you like, and Check sends that text to the server. It's checked more loosely than typing: capitals and punctuation don't matter, ä/ae and ß/ss count the same, and "10" counts the same as "zehn". A wrong answer costs a heart, like any other. "Can't speak now" skips it: no XP, no heart lost, not added to review, and it counts against neither accuracy nor the perfect bonus. A blocked microphone, nothing heard or a browser that can't listen each get a clear message.
- Every answer is checked on the server, with instant feedback: correct or not, and the right answer when wrong (a wrong multiple-choice pick turns red and the right one green). A typed answer with a small slip still counts, with a note such as `No capital here: “bin”` (also for ae instead of ä, or a lower-case noun). ä ö ü ß buttons sit under typed answers.
- A progress bar, and a results screen with XP earned, accuracy, your streak and today's progress towards the daily goal.
- XP total, daily streak, hearts and daily goal on the path and lesson pages, all worked out on the server in your own time zone:
  - **XP:** 1 per correct answer, plus 10 for completing the lesson and 5 more for a perfect one with no hints. Replaying a lesson earns XP again.
  - **Streak:** a day with at least one completed lesson (review alone doesn't count). It shows 0 once a full day is missed.
  - **Hearts:** 5 at most. A wrong answer costs one, and one comes back every 4 hours. At zero the lesson ends with no XP, and new lessons wait until a heart comes back or is earned back in review. Hearts are deliberately not a hard wall: they push you to review your mistakes.
  - **Daily goal:** marked as met when today's XP reaches it. Replays count.
- A review queue of your mistakes, with spaced repetition:
  - Every wrong answer in a lesson goes in, due straight away.
  - A right review answer moves it up a box (Leitner boxes 1–5), and it comes back 1, 3, 7 and then 14 days later. A right answer in box 5 clears it. A wrong answer sends it back to box 1.
  - Each right answer earns 1 XP and gives back a heart, and review never costs hearts. Anything you get wrong comes back once more at the end of the session.
  - The path shows how many are due, and the out-of-hearts screen goes straight to review.
- **Explain my mistake (AI):** after a wrong answer, in a lesson or in review, the feedback panel has an "Explain my mistake" button. Nothing is sent until you tap it. The server asks Gemini (`gemini-3.5-flash-lite`) for 2–3 plain-English sentences on why the answer is wrong and the rule behind it (articles, word order, umlauts and so on):
  - The key stays on the server; the browser only talks to `/api/ai/explain`.
  - Explanations are cached per exercise and wrong answer (punctuation and spaces ignored, capitals kept), so the same mistake is answered from the database without calling Gemini again.
  - Each user gets 20 new explanations a day (cached ones are free). After that the button shows "You've used today's 20 explanations. More tomorrow!"
  - It only explains answers that really are wrong, for exercises in your review queue, so it can't be used to read answers to lessons you haven't reached.
  - If Gemini is slow (10 s), fails, is rate-limited or has no key, you see "Couldn't get an explanation right now." with a "Try again" button, and the lesson carries on as normal.
- A game-like look in warm gold and deep red on a warm cream, with Nunito headings:
  - gold for actions (buttons, links, the current lesson and the answer you've picked) and for completed lessons, which get a gold check; everything else is calm wine and stone;
  - big, soft cards with plenty of space, and a coloured header strip per unit;
  - each exercise type has its own soft colour, used on the lesson cards, the lesson intro and the label above every exercise in lessons and review;
  - flat paper-cutout shapes (circle, triangle, half circle, star) behind login, onboarding, the results screen, empty review and the out-of-hearts screen, never inside lessons or review practice;
  - a gold highlight behind "Schritt für Schritt" on the login page and behind "Gut gemacht!" on the results screen, and a chunky logo with "Prep" in gold;
  - onboarding goal cards, each with its own colour and icon;
  - chunky buttons that press down, a pop on a right answer and a shake on a wrong one, a wobbling heart when you lose one, and XP that counts up on the results screen;
  - German feedback words with an English gloss ("Super! · Great!", "Fast perfekt! · Almost perfect!").

  Body text is at least 16 px, and every text colour is at least 4.5:1 against its background (checked by `tests/palette.test.ts`). Green and red are kept for right and wrong answers, and a met daily goal turns green.

  With the device's "reduce motion" setting on, nothing moves, and right and wrong still show through colour, ✓ / ✕ and the words.

  Every button and link is at least 48 px tall (checked by `tests/tap-targets.test.ts`), spacing follows an 8-point scale (`tests/spacing.test.ts`), long German words wrap with hyphens instead of overflowing, and on Android the on-screen keyboard shrinks the page so the Check button stays in view.
- A **weekly leaderboard**: this week's top 10 learners by XP (lessons and review), Monday to Sunday in your time zone, with your own rank underneath if you're further down. It shows first names only (the sign-up form says so), and the path has a card with your place. Six sample learners, labelled "Sample", keep the demo company.
- An **admin panel for lessons** at `/admin` (admins and the read-only demo admin only): every unit and lesson with completions and how each exercise is doing, the most missed exercises, each lesson's Learn step and exercises with their answers, "Preview as learner", and Export JSON. Admins can also edit a lesson's title and XP reward, edit any exercise's prompt and answers (not its type), and add exercises at the end. Saves go live at once and run the same content checks as the seed, with each problem shown next to its field. The Learn step isn't editable in the panel: it's edited only in the lesson's JSON file. Admins and the path's Admin card are described under [Admin](#admin).
- Friendly 404 and error pages ("Something went wrong", with Try again), an app icon, and a web manifest so "Add to Home Screen" shows the right name and colours.
- Basic security headers on every response (`nosniff`, no framing, a strict referrer policy, camera and location turned off, and the microphone allowed only for the site's own pages, for speaking exercises).

## Test login

Email: `demo@langprep.app`
Password: `GermanDemo123`

The demo account is created by `npm run db:seed`, already onboarded, with some history so every feature shows straight away. Dates are relative to the day the seed runs, in the time zone of the machine running it:

- "Greetings and introductions" completed yesterday and "Numbers 1–10" completed today, so "Everyday phrases" is unlocked.
- A 2-day streak and 41 XP.
- 24 of a 30 XP daily goal today, so one more lesson reaches it.
- 4 of 5 hearts, with the next one on its way.
- Two mistakes from "Greetings and introductions" in the review queue, due now. One right review answer fills the hearts back up to 5.
- 4th on this week's leaderboard, behind three sample learners; the nearest is a few XP ahead, so one more lesson moves the demo up a place.

### Admin (read-only demo)

Email: `admin@langprep.app`
Password: `AdminDemo123`

Created by the seed. It opens the admin panel (the "Admin: lessons" card on the path, or `/admin`) and can see everything, preview exercises as a learner and export lessons, but can't save changes, since its login is public.

## Run locally

You need Node.js 22 or newer (developed on Node 24) and a Postgres database. The project uses [Neon](https://neon.tech)'s free plan.

1. Install dependencies. This also generates the Prisma client.
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in the values (see below).
3. Create the database tables (also run this after pulling new migrations, before deploying them):
   ```bash
   npm run db:deploy
   ```
4. Load the courses, lesson content and the demo account:
   ```bash
   npm run db:seed
   ```
5. Start the dev server and open http://localhost:3000:
   ```bash
   npm run dev
   ```

Other commands: `npm test` (all tests), `npm run lint`, `npm run build`.

### Admin

Admins are given their role by hand, like the seed. Sign up in the app first, then:

```bash
npm run admin:grant -- you@example.com           # ADMIN: can see and edit lessons
npm run admin:grant -- you@example.com viewer    # ADMIN_VIEWER: can only look
npm run admin:grant -- you@example.com learner   # back to a normal learner
```

The role is checked in the database on every admin page and request. Edits in the panel are saved to the database and learners see them straight away, but the JSON files in `content/de/` stay the source of truth: re-running `npm run db:seed` replaces the lessons with the files. So after editing, Export JSON downloads a lesson as `<lesson id>.json` in the same format as `content/de/lessons/`: save it over that lesson's file (for example `de-u1-l1.json` over `u1-l1-greetings.json`) and commit it. The JSON files are the source of truth, and `npm run db:seed` loads them again.

### Tests

`npm test` runs Vitest. It covers:

- **Game rules and logic:** answer matching (umlauts, capitals, articles), spoken-answer matching and "Can't speak now", the streak across midnight and time zones, hearts, XP and hints, unlocking, the review boxes, the match check, the leaderboard (weeks, ties, first names) and login rate limiting.
- **Content:** every lesson file, including the rule that Learn cards only use the lesson's own words, with the right articles.
- **Explain my mistake:** the cache, the daily limit, failures and refusals, with Gemini mocked (tests never call the real API).
- **Components:** the Learn step, the Hint button, the feedback sheet's focus, the speaking exercise (with a fake speech recognition), the admin views and preview, and the tall screens' focus, rendered in jsdom.
- **Admin:** roles, exercise stats and the most missed list, Export JSON giving back every real lesson exactly, the content checks on edits (including ones that would break the Learn step or another exercise), the form's data round trip, and the edit forms rendered in jsdom.
- **Guards over the whole codebase:**
  - text colours keep 4.5:1 contrast (`palette`);
  - spacing stays on the 8-point scale (`spacing`);
  - every tap target is at least 48 px (`tap-targets`).

## Deploy

The live site runs on Vercel's free plan with the database on Neon's free plan.

1. Create a Neon database, and copy its pooled and direct connection strings.
2. Import the GitHub repo into Vercel and set the four environment variables below. The build command is the default `npm run build` (`prisma generate && next build`).
3. Apply the migrations to the database, from your machine with the same `.env`: `npm run db:deploy`. Do this before deploying code that needs a new migration. Every migration so far only adds things, so the live site keeps working in between.
4. Load the content and the demo account: `npm run db:seed`. This is by hand only, never part of a deploy.

The seed also creates six sample learners for the leaderboard (`sample+…@langprep.app`, marked as samples, with a random password nobody knows, so they can't log in). The seed is only ever run by hand. Running it again resets the demo account. It is not part of the build or deploy. It also loads the lesson content, so after changing anything in `content/` (such as the Learn cards), run it again; until then, lessons without cards in the database simply start on the exercises. Re-run it just before handing the app to a reviewer, so the demo's "yesterday" and "today" are current.

## Environment variables

| Name | What it is |
|------|------------|
| `DATABASE_URL` | Postgres connection string used by the app. On Neon, the **pooled** connection string. |
| `DIRECT_URL` | Postgres connection string used for migrations. On Neon, the **direct** (unpooled) connection string. |
| `AUTH_SECRET` | Secret used to sign session tokens, at least 32 characters. Generate one with `openssl rand -base64 32`. |
| `AI_API_KEY` | Gemini API key for "Explain my mistake" (free key from Google AI Studio). Only ever read on the server, in `src/lib/ai/gemini.ts`. Without it the app works as normal and the button shows "Couldn't get an explanation right now." |

On Vercel, set the same four variables in the project settings.

## Project structure

- `content/de/`: the lessons as JSON: exercises, Learn cards and tips. `prisma/`: the schema, migrations and the seed.
- `src/app/`: pages (`(auth)`, `onboarding`, `(app)` for logged-in users) and the API routes in `src/app/api/`, one folder per endpoint.
- `src/lib/`: server logic. `src/lib/game/` holds the pure game rules (no database), `src/lib/ai/` the Gemini feature, `src/lib/auth/` sessions, passwords and login rate limiting, `src/lib/admin/` the admin roles, stats and export.
- `scripts/grant-admin.ts`: gives an account an admin role (`npm run admin:grant`).
- `src/components/`: React components. `src/proxy.ts`: the auth gate for pages and APIs.
- `tests/`: Vitest tests.

## Architecture

See [DECISIONS.md](DECISIONS.md): the stack, data model, API, auth and game rules.

## AI chat history

Every Claude Code session used to build this project is in `ai-chat-history/`, unedited: readable `/export` files from along the way, and the complete raw session log in `ai-chat-history/raw/`. See `ai-chat-history/README.md` for what each file covers.

## Known limitations

- Sessions are stateless signed tokens: logging out clears the cookie in that browser, but a copied token stays valid until it expires (7 days).
- There is no password reset or email verification.
- The demo account's history is set when the seed runs. If nobody completes a lesson on it for a full day, its streak shows 0. Re-running the seed restores the 2-day streak, and resets everything else on the account too.
- If a review answer reaches the server but the reply is lost (a dropped phone connection) and the app sends it again, the server sees the item as already practised. The app then moves on to the next item without showing the feedback for that one. Nothing is counted twice.
- The time zone is saved once, at onboarding, and can't be changed in the app. Someone who travels keeps their streak and daily goal in their original time zone.
- Speaking needs the browser's speech recognition: Chrome, Edge and Safari have it, Firefox and some in-app browsers don't, so learners there can only tap "Can't speak now". Chrome sends the audio to Google and Safari to Apple to turn it into text. Recognition sometimes mishears; you see what it heard before checking and can say it again. Only the recognised text reaches the server, so it can't tell whether the sentence was really spoken.
- A lesson that's open while new exercises are added to it (by re-running the seed) can't be completed, because it would be missing an answer. Starting it again fixes it.
- Listening exercises send their German text to the browser, because the browser's own voice reads it aloud (and shows it when the device has no German voice). Someone reading the page source in devtools could see those answers. XP is still checked on the server. Speaking exercises show their sentence on purpose (you read it out), and every other exercise type keeps its answer on the server.
- "Explain my mistake" uses Gemini's free tier. The 20-a-day limit is per user, so many new sign-ups could still use up the shared free quota; after that, everyone sees the "Couldn't get an explanation right now" message until the quota resets.
- Explanations are written by AI and can occasionally be wrong or slightly off. The correct answer shown above them always comes from the lesson data.
- Explanations are cached and shared: two learners who make the same mistake on the same exercise see the same explanation.
- On Gemini's free tier, Google may use the prompts (the exercise, the correct answer and the learner's wrong answer; never names, emails or other account details) to improve its products.
- The model is `gemini-3.5-flash-lite`, not the newer `gemini-3.8-flash`: on the free tier 3.8 Flash took 35–60 s or more per answer in testing, too slow for a tap-and-wait button. The model name is one constant (`GEMINI_MODEL` in `src/lib/ai/gemini.ts`).
- Opening a lesson URL that doesn't exist (for example `/lesson/nope`) shows the "We couldn't find that page" screen, but with HTTP status 200 instead of 404. With Next.js Cache Components the page shell is sent (with its status) before the lesson is looked up; the page is marked `noindex`. The fix Next.js suggests is checking lesson ids in the proxy, which would mean keeping a second list of lessons in code, so it's left as is.
- Login rate limiting counts per IP + email. People sharing one IP (a school or office network) share the count for the same email only, so it rarely matters; someone trying many different emails isn't slowed down by it.
- The leaderboard shows your first name to other learners in the course. There's no setting to hide it.
- The sample learners' XP is fixed when the seed runs. When a new week starts they drop off the board, so the demo can be alone on it until the seed runs again.
- The leaderboard counts each learner's XP by their own calendar days, so for learners in very different time zones the week's edge can be a few hours apart.
- The admin panel can't edit the Learn step (it's JSON-only), delete or reorder exercises, change an exercise's type or add lessons. Panel edits are lost when the seed runs again unless they were exported and committed first.
- Changing an exercise doesn't touch learners' past answers or review items for it, so its stats mix answers to the old and new version.
- The admin panel's Export JSON writes standard two-space JSON, so a committed export changes the formatting of the hand-written files (the content is the same). Its file name is the lesson id, not the repo's file name.
- Admin pages for someone who isn't an admin show the 404 page, but with status 200 (the same Cache Components limit as `/lesson/nope`); the admin API answers 403.
- There's no Content-Security-Policy header. Next.js adds inline scripts, so a strict policy would need nonces on every page; the other basic security headers are set.
