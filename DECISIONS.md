# Architecture decisions

## 1. Language pair
Choice: English → German
How onboarding handles "pick a target language": The picker lists German as available, with Spanish and French shown as "coming soon" (Course.isAvailable = false). Only German can be selected.
Why:
- It's the example in the brief.
- German grammar (der/die/das, capitalised nouns, umlauts) produces mistakes that are worth explaining, which suits the AI feature.
- Browsers and phones have a built-in German voice (de-DE), so listening exercises need no API.

## 2. Stack and hosting
Frontend: Next.js (App Router) with TypeScript and Tailwind CSS
Backend: Next.js API routes in the same project
Database: Postgres, accessed through Prisma (schema, migrations and seed script)
Hosting for the app: Vercel (free Hobby plan)
Hosting for the database: Neon (free plan)
Why:
- One project and one deploy on one domain: no CORS and no cross-domain cookies for browsers to block.
- No sleeping server: the reviewer's first visit doesn't wait for a cold start, and Neon wakes in a fraction of a second.
- The data is relational (units, lessons, exercises, per-user progress, one review item per user per exercise), so Postgres can enforce it with foreign keys and unique constraints.
- Builds on React and Vercel, which I've used before.

## 3. Data model

Content:
- Course: id, languageCode, name, isAvailable (false shows as "coming soon")
- Unit: id, courseId, order, title
- Lesson: id, unitId, order, title, xpReward, learn (JSON with the Learn step's word cards and grammar tip, §10; empty for a lesson without one)
- Exercise: id, lessonId, order, type (MULTIPLE_CHOICE, WORD_BANK, FILL_BLANK, LISTENING, SPEAKING), prompt, data (JSON with the type-specific options and the correct answer; the answer fields are never sent to the browser, and only what's needed to render the exercise is)

Users and progress:
- User: id, email (unique), passwordHash, name, courseId (empty until onboarding is done), dailyXpGoal, timeZone, totalXp, hearts, heartsUpdatedAt, currentStreak, longestStreak, lastActiveDate (user's local date), isSample (a sample learner made by the seed for the leaderboard, §13), role (LEARNER, ADMIN or ADMIN_VIEWER, §6), createdAt
- LessonProgress: userId + lessonId (unique together), completedAt, bestAccuracy, timesCompleted. A lesson is unlocked when the lesson before it has a progress row.
- LessonAttempt: id, userId, lessonId, startedAt, finishedAt, correctCount, totalCount, xpEarned, status (IN_PROGRESS, COMPLETED, FAILED), hintedExerciseIds (the exercises a hint was shown for; any hint cancels the perfect bonus, §8). Feeds the results screen and stops the same lesson being submitted twice.
- AttemptAnswer: attemptId + exerciseId (unique together), answer, correct, skipped ("Can't speak now" on a speaking exercise, §8), answeredAt. Records each answer in an attempt, so the same exercise can't be answered twice to inflate XP (sending an answer again, for example a retry on a bad connection, returns the first result without changing anything), and a lesson can only be completed once every exercise has an answer.
- DailyActivity: userId + date (unique together, user's local date), xpEarned, lessonsCompleted, aiExplanations. Drives the daily goal and the streak; aiExplanations counts today's new AI explanations for the daily limit (§11). Indexed by date for the weekly leaderboard (§13).
- ReviewItem: userId + exerciseId (unique together), box (1–5), dueAt, timesWrong, lastWrongAnswer
- AiExplanation: exerciseId + normalisedWrongAnswer (unique together), explanation. Caches AI answers so repeated mistakes don't use up the free quota.
- LoginThrottle: key (an HMAC of client IP + email), failures, windowStart. Counts failed logins for the rate limit (§6).

## 4. How lesson content is stored
Choice: JSON files in content/de/, loaded into Postgres by a seed script
Why: The content is readable and versioned in the repo, and the database holds it alongside user data for queries and unlocking.

Content plan (at least 3 lessons):
- Unit 1, Basics: Greetings and introductions; Numbers 1–10; Everyday phrases
- Unit 2, Everyday life: Food and drinks; Family

Each lesson file also has a `learn` block for the Learn step (§10): 3–5 cards (German, English, and for nouns the article and any plural) and one short grammar tip with an example. The content checks (run by the seed and the tests) only allow words that appear in that lesson's exercises, require der/die/das on any noun the exercises list as a noun, and require the same article the right answers use.

## 5. API

| Method | Path | What it does | Login needed? |
|--------|------|--------------|---------------|
| POST | /api/auth/signup | Create an account (email, password, name) and log in | No |
| POST | /api/auth/login | Log in and set the session cookie. 429 after 10 failed tries in 15 minutes from the same IP for the same email (§6) | No |
| POST | /api/auth/logout | Clear the session cookie | Yes |
| GET | /api/me | Current user: XP, hearts (after refill), streak, today's XP against the daily goal, onboarding status | Yes |
| GET | /api/courses | Courses for the onboarding picker, with availability | Yes |
| POST | /api/onboarding | Save course, daily XP goal and time zone | Yes |
| GET | /api/path | Units and lessons with locked, unlocked and completed status, and how many new words each lesson's Learn step has | Yes |
| POST | /api/lessons/:lessonId/attempts | Start a lesson. Refused if the lesson is locked or the user has 0 hearts. Returns exercises without answers, the Learn step's cards and tip, and whether this is the user's first time through the lesson | Yes |
| POST | /api/attempts/:attemptId/hint | A hint for one fill-in-the-blank or word-bank exercise (exerciseId): the first letter or first word, from the server. Recorded on the attempt, so the lesson loses its perfect bonus. Asking again for the same exercise counts once. Refused for other types, answered exercises and ended attempts | Yes |
| POST | /api/attempts/:attemptId/answers | Check one answer. Returns correct or not, the correct answer, and hearts left. Wrong answers go into the review queue. For a speaking exercise, `{ exerciseId, skip: true }` instead of an answer records "Can't speak now" (§8); refused (400) for other types | Yes |
| POST | /api/attempts/:attemptId/complete | Finish a lesson. Returns XP earned, accuracy, streak and daily goal progress | Yes |
| GET | /api/review | Review items that are due, as exercises without answers | Yes |
| GET | /api/admin/lessons | Admin overview: units and lessons with completions, each exercise's answers, right rate and review count, and the most missed exercises (§13) | Admin or demo admin |
| GET | /api/admin/lessons/:lessonId | One lesson in full, answers included, with each exercise's stats. 404 for an unknown lesson | Admin or demo admin |
| PATCH | /api/admin/lessons/:lessonId | Save the lesson's title and XP reward (1–100). Checked with the seed's content rules; 400 with each problem's field | Admin |
| PUT | /api/admin/exercises/:exerciseId | Save an exercise's prompt and data; the type can't change. Checked against the whole lesson with the seed's content rules; 400 with each problem's field. Clears the exercise's cached AI explanations | Admin |
| POST | /api/admin/lessons/:lessonId/exercises | Add an exercise (type, prompt, data) at the end of the lesson, checked the same way | Admin |
| GET | /api/admin/lessons/:lessonId/export | The lesson as a content JSON file (attachment), to save over its file in content/de/lessons/ and commit | Admin or demo admin |
| GET | /api/leaderboard | This week's top 10 learners in your course by XP (first names only), and your own rank (§13) | Yes |
| POST | /api/review/:reviewItemId/answer | Check a review answer and move the item between boxes | Yes |
| POST | /api/ai/explain | Explain why an answer was wrong (exerciseId, wrong answer). Served from the cache when possible. Refused (400) if the answer is actually right, 404 if the exercise isn't in the user's review queue, 429 after the daily limit, 503 if the AI can't answer | Yes |

## 6. Auth
How users sign up and log in: My own email and password sign-up and login, with passwords hashed using bcrypt
How a login is kept (cookie or token, and where it's stored): A signed session token in an httpOnly, secure, SameSite=Lax cookie, valid for 7 days
Test account: demo@langprep.app / GermanDemo123, created by the seed script with Lesson 1 completed yesterday, Lesson 2 completed today (so Lesson 3 is unlocked), a 2-day streak, a 30 XP daily goal with 24 XP earned today (so the reviewer can watch the bar fill and the goal get met with one more lesson), 4 of 5 hearts with the refill timer running, and two review items due now, so the reviewer sees every feature straight away. The dates are relative to the day the seed runs, in the time zone of the machine running it, which is also saved as the demo user's time zone. The seed is run by hand just before submitting, never on deploy; re-running it resets the demo account. If nobody uses the account for a full day, its streak shows 0 (listed in the README's known limitations). New sign-ups go through onboarding.
Login rate limiting: at most 10 failed logins per client IP + email in a 15-minute window (counted from the first failure). After that, that IP + email gets 429 "Too many attempts. Try again in X min." until the window ends, even with the right password; a successful login clears the count. It's keyed on IP + email, not the email alone, because the demo login is public: an email-only lockout would let anyone lock reviewers out of the demo account. The count lives in a LoginThrottle table (key, failures, windowStart), where the key is an HMAC of IP + email with AUTH_SECRET, so no IP addresses are stored. The IP is the first x-forwarded-for address, which Vercel sets.
Admin roles: User.role is LEARNER (everyone who signs up), ADMIN (can see and edit lessons) or ADMIN_VIEWER (can see everything an admin sees, answers included, but not save). Roles are given by hand with `npm run admin:grant -- <email> [admin|viewer|learner]`, run like the seed against the database; nothing about roles is in environment variables. The role isn't in the session token, so every admin page and admin API route checks it in the database: logged out gets 401, anyone else 403 on the API and the 404 page on /admin. The seed creates a read-only demo admin, admin@langprep.app / AdminDemo123, whose login is public in the README, so it must never be able to change lessons for everyone.
Why: The brief makes auth my decision, so I build it myself instead of handing it to a hosted service. Being on one domain means the cookie works without cross-site problems.

## 7. Where answers are checked
Choice: On the server, one request per answer
Why: Correct answers never reach the browser, so XP can't be faked, and one request per answer is still fast enough to feel instant.
Hints (the first letter for fill in the blank, the first word for the word bank) are worked out on the server from the stored answer and sent one at a time on request, so the answers themselves still stay on the server, and the server knows a hint was used.
Learn step cards are sent to the browser on purpose: they exist to show the new words, in German and English, before the exercises. Some exercises ask for exactly those words, which is the point of teaching them first.
Exception: listening exercises. The browser needs the German text to read it aloud (and to show it when the device has no German voice), so that text, which is also the answer, is sent with the exercise. XP is still checked and awarded on the server. Listed in the README's known limitations.
Speaking exercises send their German sentence too, because the learner has to read it out. The browser's speech recognition turns what they say into text, and only that text is sent and checked on the server, so the server can't tell whether it was really spoken. Listed in the README's known limitations.

Answer matching rules (typed answers):
- Ignore extra spaces and all punctuation (. , ! ? ; : … and quotation marks), wherever it is in the answer.
- Apostrophes and hyphens are part of words (geht's), so they are kept, but curly and straight apostrophes (’ and ') count as the same, since phone keyboards type the curly one.
- Accept ae/oe/ue/ss for ä/ö/ü/ß, but count it as correct with a note showing the proper spelling.
- Accept a lower-case noun with a note that German nouns are capitalised. Nouns are listed in the exercise data.
- Accept a wrong capital on the first letter of the answer (for example "guten Tag" for "Guten Tag"), with a note showing the proper spelling. Any other difference in capitals counts as wrong.
- When the answer includes an article (der/die/das), it must be the right one.

Spoken answers (speaking exercises): speech recognition decides the spelling, so capitals and all punctuation are ignored, ä/ae, ö/oe, ü/ue and ß/ss count as the same, and a number counts as digits or as a word ("10" or "zehn", 0–20 and the tens). The words and their order must still match. No notes, since nothing was typed.

## 8. Game rules
What counts as a streak day: A day on which at least one lesson is completed. Completing a lesson when lastActiveDate was yesterday adds 1; on the same day it changes nothing; after a missed day it resets to 1. The streak shows as 0 once a full day has been missed.
How "today" is worked out in the user's time zone: Always the current date in the time zone saved on the user. The streak, daily goal and DailyActivity all use it.
Hearts (starting number, when one is lost, how they refill, what happens at zero):
- Start at 5, maximum 5.
- Lose 1 for each wrong answer in a lesson, speaking exercises included. The learner sees what speech recognition heard and can say it again before checking, so a mishearing doesn't have to cost a heart.
- Refill 1 every 4 hours, worked out on the server from heartsUpdatedAt whenever the user is loaded, so no scheduled job is needed.
- Each correct answer in review practice also gives back 1 heart.
- At zero, the current lesson ends as failed (no XP, not marked complete), and new lessons can't be started until a heart refills or is earned back in review. Review practice is always open.
- Hearts are deliberately not a hard wall. Every heart lost comes from a wrong answer, which puts that exercise in the review queue, and a correct review answer gives the heart back. So a learner at zero can always earn hearts back by reviewing their mistakes. The point of hearts here is to push people to review, not to lock them out.
XP (per correct answer, per lesson, any bonus): 1 XP per correct answer, plus the lesson's xpReward (10) when it's completed, plus 5 for a perfect lesson with no hints used (a hint on any exercise cancels the +5, nothing else). Replaying a completed lesson earns XP again. 1 XP per correct review answer. The Learn step before the exercises earns no XP and costs no hearts.
"Can't speak now" (speaking exercises only, for a learner who can't use the microphone, or a browser that can't listen): the exercise counts as neither right nor wrong. It earns no XP, costs no heart, isn't added to the review queue, and counts against neither accuracy nor the perfect bonus (accuracy is right answers out of the exercises not skipped). It's recorded as a skipped answer, so the lesson can still be completed. In review practice it simply moves on, and the item stays due.
Daily goal options: 10 (casual), 20 (regular), 30 (serious), 50 (intense), chosen at onboarding.

## 9. Review queue
What gets added: Every exercise answered wrongly in a lesson goes in at box 1, due immediately. If it's already in the queue, it goes back to box 1 and timesWrong goes up by 1.
When an item leaves the queue: Each correct review answer moves it up one box, and a correct answer in box 5 removes it. A wrong review answer sends it back to box 1.
Spacing: Leitner boxes 1–5. After a correct answer the next due date is 1 day (box 2), 3 days (box 3), 7 days (box 4) and 14 days (box 5) later. This also covers the spaced-repetition stretch goal.
Does review practice cost hearts or earn XP: It never costs hearts. Each correct answer earns 1 XP (which counts towards the daily goal) and gives back 1 heart.

## 10. Exercise types
Which ones: Multiple-choice translation, build a sentence from a word bank, fill in the blank, listening, and speaking (added after M7, one at the end of each lesson)
How each type's data is shaped: One Exercise table with a type column and a JSON data field per type:
- MULTIPLE_CHOICE: options (4 strings) and the answer
- WORD_BANK: words (including a few distractors) and the answer as an ordered list of words
- FILL_BLANK: a sentence with ___ for the gap, the answer, any other accepted answers, and the nouns in the answer
- LISTENING: the German text the browser reads aloud with the de-DE voice; the learner types what they hear, and the text is the answer. Also lists the nouns in the text. If the device has no German voice, the text is shown instead and the exercise counts as normal.
- SPEAKING: a German sentence to say aloud, and its English translation shown under it. The browser's speech recognition (de-DE; Chrome, Edge and Safari, not Firefox) listens; the learner sees "We heard: …", can say it again as often as they like, and taps Check to send that text. Errors (microphone blocked, nothing heard, no microphone, no connection) each get a clear message. "Can't speak now" is always there (§8). A speaker button reads the sentence first when the device has a German voice. The sentence may only use words from the lesson's other exercises (checked by the content tests). The site's Permissions-Policy allows the microphone for its own pages only.

Learn step: before a lesson's first exercise, a short step (under a minute) shows the lesson's new words from its `learn` data:
- 3–5 flip cards: German on the front (nouns with a der/die/das chip), and a tap flips it to show the English under the German, plus the plural if there is one. A speaker button reads the German with the same de-DE voice as listening exercises; it's hidden when the device has no German voice.
- One grammar tip card with an example.
- A quick check: match 3 German words to their English, picked at random from the cards. A right pair locks in green with ✓, a wrong one shows red with ✕ and resets. Matching all 3 starts the exercises. It's practice only: nothing is sent to the server and nothing is scored.
- It shows automatically the first time through a lesson. On replays (once the lesson has been completed) there is a "Skip to exercises" button.
- Card flips and the wrong-pair shake only move when the device allows motion.
Hints: fill-in-the-blank and word-bank exercises have a "Hint" button that shows the first letter or the first word. The button says a hint means no perfect bonus.

## 11. AI feature
Feature: "Explain my mistake". After a wrong answer, in a lesson or in review, an "Explain my mistake" button asks the AI to explain in 2–3 short sentences of simple English why the answer was wrong and the rule behind it, using the exercise, the correct answer and the learner's answer. Nothing is sent until the button is tapped.
Provider and model: Gemini API, `gemini-3.5-flash-lite` on the free tier, called only from the server with the key in AI_API_KEY. The model name is one constant (`GEMINI_MODEL` in src/lib/ai/gemini.ts). Flash-Lite rather than the newer gemini-3.8-flash, because 3.8 Flash took 35–60 s or more per answer on the free tier when tested (December 2026), while Flash-Lite answered in about a second.
Rules:
- An explanation can only be asked for an exercise the user has in their review queue (every wrong answer puts it there), so the endpoint can't be used to read answers for lessons the user hasn't reached.
- The server checks the answer again and refuses if it's actually right (including answers accepted with a note).
- Answers are cached in AiExplanation per exercise and normalised wrong answer (punctuation and extra spaces ignored, capitals kept because they can be the mistake). A cached answer never calls Gemini.
- Each user can get 20 new explanations per local day; cached ones don't count. The count is DailyActivity.aiExplanations, taken atomically before calling Gemini and given back if the call fails.
What the user sees if the AI call fails (no key, a 10 s timeout, an error or a rate limit): "Couldn't get an explanation right now." with a "Try again" button, and the correct answer still shown. The lesson carries on as normal. After the daily limit: "You've used today's 20 explanations. More tomorrow!"
Why: It helps at the moment of the mistake, it's small enough to finish and test properly, German grammar gives it real content, and the cache keeps it within the free quota.

## 12. Testing
What gets automated tests: Vitest unit tests for answer matching (umlauts, capitals, articles), the streak across midnight and different time zones, the heart refill calculation, lesson unlocking, the review box moves, Explain my mistake (cache, daily limit, failure fallback, refusing right answers) with Gemini mocked, so tests never call the real API, the Learn content rules, hints and the hint's effect on XP, the match check, the Learn step, hint, feedback and speaking components rendered in jsdom (speaking with a fake speech recognition), spoken-answer matching and "Can't speak now", login rate limiting, and the weekly leaderboard (week range across time zones, ties, first names, your own row). Guard tests over the whole codebase keep text contrast at 4.5:1, spacing on the 8-point scale and every tap target at least 48px. Every screen is also checked by hand on a phone and on desktop.

## 13. Stretch goals (only after every must-have works)
- Spaced repetition: already covered by the Leitner review queue.
- Speaking exercise: built after M7 (§10).
- Admin panel for lessons (built after M7, in two parts):
  - Part 1, view: /admin lists every unit and lesson with completions and how each exercise is doing (answers given in lessons, share right, learners with it in review), and the 5 most missed exercises. /admin/lessons/:lessonId shows the Learn step and every exercise with its answers and stats, and "Preview as learner" renders it with the same component learners get, from the same answer-free data (nothing is sent or scored). Export JSON downloads the lesson in the content file format.
  - Part 2, edit: lesson title and XP reward; each exercise's prompt and data; adding an exercise at the end. No deleting, reordering, new lessons or type changes, and no Learn step editor: the Learn step is edited only in the JSON files and loaded with the seed. Every save runs the seed's content rules over the whole lesson in one transaction (the lesson row is locked), so the panel can't save what the seed would refuse, including a change that breaks a Learn card or another exercise's speaking sentence. The demo admin (ADMIN_VIEWER) gets 403 on every save.
  - Edits are saved to the database and go live at once. The JSON files in content/ stay the source of truth (§4): Export JSON, save it over the lesson's file and commit it, because re-running the seed loads the files again and replaces anything not exported.
- Weekly leaderboard (built after M7):
  - The week runs Monday to Sunday in the viewer's own time zone, and the board resets on Monday. Each learner's XP is the sum of their DailyActivity.xpEarned (lessons and review) on those dates. Dates are each learner's own calendar days, so two learners in very different time zones can be a few hours apart at the week's edge.
  - It shows learners in the viewer's course with more than 0 XP this week: the top 10, and the viewer's own row underneath with their real rank when they're further down. Equal XP shares a rank (1, 2, 2, 4).
  - Only first names are shown: the first word of the name given at sign-up, at most 20 characters. The sign-up form says so under the name field. Emails and full names never leave the server.
  - The seed adds 6 sample learners (User.isSample), labelled "Sample" on the board, with a random unknown password so nobody can log in as them. Their weekly XP is set around the demo account's, so the demo is 4th and one more lesson moves it up a place. Their XP is fixed when the seed runs, so they drop off the board when a new week starts until the seed runs again.
