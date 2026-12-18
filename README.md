# Language Prep

Live site: https://language-prep.vercel.app
Language pair: English → German

Bite-sized German lessons with a learning path, XP, a daily streak, hearts, a daily goal, a review queue and an AI "Explain my mistake" button. The architecture is described in [DECISIONS.md](DECISIONS.md).

## Features

Built so far (milestones M1–M6):

- Sign up, log in and log out with email and password. Pages and APIs are closed to logged-out users.
- Onboarding on first login: pick a course (German; Spanish and French are shown as "coming soon") and a daily XP goal. Your time zone is saved from the browser. Returning users skip onboarding.
- A learning path of 2 units and 5 lessons (40 exercises), loaded from JSON files in `content/de/`. Each lesson card shows its exercise count and types.
- Lessons unlock one at a time. The server enforces it: a locked lesson can't be started from its URL or through the API, and neither can any lesson when you have 0 hearts.
- A **Learn step** before each lesson's exercises, from the lesson's data (under a minute):
  - 3–5 flip cards with the lesson's new words: German first (nouns with a clear der/die/das chip), tap to see the English and any plural, and a speaker button that reads it in German;
  - one grammar tip card with an example (for example *mein* vs *meine*);
  - a quick check matching 3 German words to their English before the exercises start.

  It shows automatically the first time through a lesson; replays have a "Skip to exercises" button. It gives no XP and costs no hearts. The cards only use words from that lesson's exercises (checked by the seed and the tests).
- A **Hint** button on fill-in-the-blank and word-bank exercises shows the first letter or the first word. It comes from the server, and using one means no +5 perfect bonus for that lesson (the button says so).
- A full-screen lesson player with four exercise types: multiple choice, build a sentence from a word bank, fill in the blank, and listening (read aloud by the browser's German voice, with a slow option).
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

Still to come (M7): final mobile polish and checks.

## Test login

Email: `demo@langprep.app`
Password: `GermanDemo123`

The demo account is created by `npm run db:seed`, already onboarded, with some history so every feature shows straight away. Dates are relative to the day the seed runs, in the time zone of the machine running it:

- "Greetings and introductions" completed yesterday and "Numbers 1–10" completed today, so "Everyday phrases" is unlocked.
- A 2-day streak and 39 XP.
- 23 of a 30 XP daily goal today, so one more lesson reaches it.
- 4 of 5 hearts, with the next one on its way.
- Two mistakes from "Greetings and introductions" in the review queue, due now. One right review answer fills the hearts back up to 5.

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

Other commands: `npm test` (unit tests), `npm run lint`, `npm run build`.

The seed is only ever run by hand. Running it again resets the demo account. It is not part of the build or deploy. It also loads the lesson content, so after changing anything in `content/` (such as the Learn cards), run it again; until then, lessons without cards in the database simply start on the exercises. Re-run it just before handing the app to a reviewer, so the demo's "yesterday" and "today" are current.

## Environment variables

| Name | What it is |
|------|------------|
| `DATABASE_URL` | Postgres connection string used by the app. On Neon, the **pooled** connection string. |
| `DIRECT_URL` | Postgres connection string used for migrations. On Neon, the **direct** (unpooled) connection string. |
| `AUTH_SECRET` | Secret used to sign session tokens, at least 32 characters. Generate one with `openssl rand -base64 32`. |
| `AI_API_KEY` | Gemini API key for "Explain my mistake" (free key from Google AI Studio). Only ever read on the server, in `src/lib/ai/gemini.ts`. Without it the app works as normal and the button shows "Couldn't get an explanation right now." |

On Vercel, set the same four variables in the project settings.

## Architecture

See [DECISIONS.md](DECISIONS.md).

## AI chat history

Every Claude Code session used to build this project is in ai-chat-history/.

## Known limitations

- Sessions are stateless signed tokens: logging out clears the cookie in that browser, but a copied token stays valid until it expires (7 days).
- There is no password reset or email verification.
- The demo account's history is set when the seed runs. If nobody completes a lesson on it for a full day, its streak shows 0. Re-running the seed restores the 2-day streak, and resets everything else on the account too.
- If a review answer reaches the server but the reply is lost (a dropped phone connection) and the app sends it again, the server sees the item as already practised. The app then moves on to the next item without showing the feedback for that one. Nothing is counted twice.
- The time zone is saved once, at onboarding, and can't be changed in the app. Someone who travels keeps their streak and daily goal in their original time zone.
- Listening exercises send their German text to the browser, because the browser's own voice reads it aloud (and shows it when the device has no German voice). Someone reading the page source in devtools could see those answers. XP is still checked on the server, and every other exercise type keeps its answer on the server.
- "Explain my mistake" uses Gemini's free tier. The 20-a-day limit is per user, so many new sign-ups could still use up the shared free quota; after that, everyone sees the "Couldn't get an explanation right now" message until the quota resets.
- Explanations are written by AI and can occasionally be wrong or slightly off. The correct answer shown above them always comes from the lesson data.
- Explanations are cached and shared: two learners who make the same mistake on the same exercise see the same explanation.
- On Gemini's free tier, Google may use the prompts (the exercise, the correct answer and the learner's wrong answer; never names, emails or other account details) to improve its products.
- The model is `gemini-3.5-flash-lite`, not the newer `gemini-3.8-flash`: on the free tier 3.8 Flash took 35–60 s or more per answer in testing, too slow for a tap-and-wait button. The model name is one constant (`GEMINI_MODEL` in `src/lib/ai/gemini.ts`).
- Opening a lesson URL that doesn't exist (for example `/lesson/nope`) shows the "could not be found" page, but with HTTP status 200 instead of 404. The page checks the lesson while it is already streaming, after the status has been sent.
