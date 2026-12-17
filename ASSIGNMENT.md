# Assignment brief: Language Prep Web App

Build, deploy and submit a **Language Prep Web App** within **2 days (48 hours)** of receiving the email.

## Rules

- Any AI agent may be used (Claude Code, Cursor, Copilot, ChatGPT, etc.), but the architecture decisions (stack, data model, API design, auth) must be my own.

## What to submit

Reply to the email within 2 days with:

1. **GitHub repo** link (public, or give the reviewer access).
2. **Live URL** on any free service, such as Vercel, Netlify or Render.
3. **AI chat history:** the complete, unedited export of every AI conversation used, in an `ai-chat-history/` folder in the repo.
4. **README.md:** how to run it locally, a test login and known limitations.

## The project

A gamified, bite-sized language-learning web app (a website, not a native mobile app) with Duolingo-style mechanics, built with my own design and content. Pick one language pair (for example English to German) and write at least 3 lessons.

### Must-have

1. Login and onboarding: pick a target language and a daily XP goal.
2. A learning path of units, lessons and exercises; each lesson unlocks after the previous one.
3. At least 3 exercise types, such as multiple-choice translation, match the pairs, fill in the blank, build a sentence from a word bank, or listening.
4. Instant feedback on each answer, a progress bar and a results screen with XP and accuracy.
5. XP, a daily streak (time-zone aware), hearts and a daily goal.
6. Wrong answers go into a review queue the learner can practise.
7. Lesson content stored as data (database or JSON), not hard-coded in the UI.
8. Responsive design that also works well in a phone's browser.
9. **AI feature:** at least one useful AI feature using any AI API, such as Gemini, OpenAI, Claude or Groq (a free tier such as Gemini or Groq is enough). For example: AI-generated exercises, explaining why an answer was wrong, or an AI conversation partner.

### Stretch (optional)

Spaced repetition, weekly leaderboard, speaking exercise, admin panel for lessons.
