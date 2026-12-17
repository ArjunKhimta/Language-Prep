# Language Prep

Live site: _not deployed yet_
Language pair: English → German

Bite-sized German lessons with a learning path, XP, a daily streak, hearts, a daily goal, a review queue and an AI "Explain my mistake" button. The architecture is described in [DECISIONS.md](DECISIONS.md).

## Features

Built so far (milestone M1):

- Sign up, log in and log out with email and password. Pages and APIs are closed to logged-out users.
- Onboarding on first login: pick a course (German; Spanish and French are shown as "coming soon") and a daily XP goal. Your time zone is saved from the browser. Returning users skip onboarding.

Coming in later milestones: the learning path, the lesson player, XP, streak, hearts, the daily goal, the review queue and the AI feature.

## Test login

Email: `demo@langprep.app`
Password: `GermanDemo123`

The demo account is created by `npm run db:seed`, already onboarded (German, 20 XP daily goal).

## Run locally

You need Node.js 22 or newer (developed on Node 24) and a Postgres database. The project uses [Neon](https://neon.tech)'s free plan.

1. Install dependencies. This also generates the Prisma client.
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in the values (see below).
3. Create the database tables:
   ```bash
   npm run db:deploy
   ```
4. Load the courses and the demo account:
   ```bash
   npm run db:seed
   ```
5. Start the dev server and open http://localhost:3000:
   ```bash
   npm run dev
   ```

Other commands: `npm test` (unit tests), `npm run lint`, `npm run build`.

The seed is only ever run by hand. Running it again resets the demo account. It is not part of the build or deploy.

## Environment variables

| Name | What it is |
|------|------------|
| `DATABASE_URL` | Postgres connection string used by the app. On Neon, the **pooled** connection string. |
| `DIRECT_URL` | Postgres connection string used for migrations. On Neon, the **direct** (unpooled) connection string. |
| `AUTH_SECRET` | Secret used to sign session tokens, at least 32 characters. Generate one with `openssl rand -base64 32`. |
| `AI_API_KEY` | Gemini API key for the "Explain my mistake" feature (used from milestone M6). Only ever used on the server. |

On Vercel, set the same four variables in the project settings.

## Architecture

See [DECISIONS.md](DECISIONS.md).

## AI chat history

Every Claude Code session used to build this project is in ai-chat-history/.

## Known limitations

- Sessions are stateless signed tokens: logging out clears the cookie in that browser, but a copied token stays valid until it expires (7 days).
- There is no password reset or email verification.
