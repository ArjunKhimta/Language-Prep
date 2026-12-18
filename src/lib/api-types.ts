import type { LearnContent } from "./content/schema";
import type { ClientExercise } from "./exercises";

// Response bodies of the lesson endpoints, shared by the route handlers and
// the lesson player. Type-only: nothing here runs in the browser.

export type AttemptStatus = "IN_PROGRESS" | "COMPLETED" | "FAILED";

/** POST /api/lessons/:lessonId/attempts (201) */
export type StartAttemptResponse = {
  attemptId: string;
  lesson: { id: string; title: string; unitTitle: string };
  hearts: number;
  exercises: ClientExercise[];
  /** The Learn step's cards and tip, or null when the lesson has none (DECISIONS.md §10). */
  learn: LearnContent | null;
  /** True until the lesson has been completed once. Replays can skip the Learn step. */
  firstTime: boolean;
};

/** POST /api/attempts/:attemptId/hint (200) */
export type HintResponse = { exerciseId: string; hint: string };

/** POST /api/attempts/:attemptId/answers (200) */
export type AnswerResponse = {
  correct: boolean;
  correctAnswer: string;
  note: string | null;
  hearts: number;
  nextHeartAt: string | null;
  status: AttemptStatus;
  answeredCount: number;
  totalCount: number;
  /** True when this exercise was already answered: the first result, with nothing changed. */
  repeated: boolean;
  /** True for "Can't speak now": neither right nor wrong, no heart lost, not added to review. */
  skipped: boolean;
};

/** POST /api/attempts/:attemptId/complete (200) */
export type CompleteResponse = {
  xpEarned: number;
  /** `hintsUsed` exercises had a hint shown; any hint cancels the perfect bonus. */
  xp: { correct: number; completion: number; perfectBonus: number; hintsUsed: number };
  accuracy: number;
  correctCount: number;
  totalCount: number;
  /** Speaking exercises skipped with "Can't speak now". Accuracy leaves them out. */
  skippedCount: number;
  nextLessonId: string | null;
  /** The streak after this lesson. `extendedToday` is true if this was today's first lesson. */
  streak: { current: number; longest: number; extendedToday: boolean };
  /** Today's XP (this lesson included) against the goal. `justMet` is true if this lesson reached it. */
  dailyGoal: { goal: number; todayXp: number; met: boolean; justMet: boolean; percent: number };
};

/** Every error response. `code` is set where the client needs to react differently. */
export type ApiErrorBody = {
  error: string;
  code?:
    | "LOCKED"
    | "NO_HEARTS"
    | "ATTEMPT_FINISHED"
    | "ALREADY_COMPLETED"
    | "ATTEMPT_FAILED"
    | "NOT_FINISHED"
    | "NOT_DUE"
    | "NOT_IN_REVIEW"
    | "NOT_WRONG"
    | "AI_LIMIT"
    | "AI_UNAVAILABLE"
    | "NO_HINT"
    | "ALREADY_ANSWERED"
    | "TOO_MANY_ATTEMPTS"
    | "NOT_SKIPPABLE"
    | "INVALID_CONTENT";
  /** With INVALID_CONTENT: which form field each problem belongs to ("form" for the whole form). */
  fieldErrors?: { field: string; message: string }[];
  nextHeartAt?: string | null;
  status?: AttemptStatus;
};

/** One review item to practise: the exercise without its answer. */
export type ReviewItemForClient = {
  reviewItemId: string;
  box: number;
  timesWrong: number;
  exercise: ClientExercise;
};

/** GET /api/review */
/** How an exercise is doing with learners, in the admin panel. */
export type AdminExerciseStats = { answered: number; correct: number; rightRate: number | null; inReview: number };

/** GET /api/admin/lessons (admins and the read-only demo admin). */
export type AdminOverviewResponse = {
  canEdit: boolean;
  courses: {
    id: string;
    name: string;
    units: {
      id: string;
      order: number;
      title: string;
      lessons: {
        id: string;
        order: number;
        title: string;
        xpReward: number;
        /** Learners who have completed it. */
        completions: number;
        exercises: { id: string; type: string; prompt: string; stats: AdminExerciseStats }[];
      }[];
    }[];
  }[];
  /** The exercises learners get wrong most, worst first. */
  mostMissed: { id: string; type: string; prompt: string; stats: AdminExerciseStats }[];
};

/** GET /api/admin/lessons/:lessonId: the lesson in full, answers included. */
export type AdminLessonResponse = {
  canEdit: boolean;
  lesson: {
    id: string;
    unitId: string;
    order: number;
    title: string;
    xpReward: number;
    learn: unknown;
    unitTitle: string;
    completions: number;
    exercises: { id: string; order: number; type: string; prompt: string; data: unknown; stats: AdminExerciseStats }[];
  };
};

/** GET /api/leaderboard: this week's top 10 (first names only) and your own place. */
export type LeaderboardResponse = {
  weekStart: string; // Monday, "2026-12-14"
  weekEnd: string; // Sunday
  entries: { rank: number; firstName: string; xp: number; isYou: boolean; isSample: boolean }[];
  /** null when you have no XP this week. */
  you: { rank: number; xp: number } | null;
};

export type ReviewListResponse = {
  items: ReviewItemForClient[];
  /** All due items, which can be more than the session's `items`. */
  dueCount: number;
  hearts: { current: number; max: number; nextHeartAt: string | null };
};

/** POST /api/review/:reviewItemId/answer */
export type ReviewAnswerResponse = {
  correct: boolean;
  correctAnswer: string;
  note: string | null;
  /** True when a correct answer in box 5 took the item out of the queue. */
  removed: boolean;
  /** The item's box now, or null if removed. */
  box: number | null;
  /** When it's due again, or null if removed. Now, after a wrong answer. */
  nextDueAt: string | null;
  xpEarned: number;
  hearts: number;
  heartGained: boolean;
  nextHeartAt: string | null;
  dailyGoal: { goal: number; todayXp: number; met: boolean; justMet: boolean; percent: number };
};

/** POST /api/ai/explain */
export type ExplainResponse = {
  explanation: string;
  /** True when the explanation came from the cache (no new Gemini call). */
  cached: boolean;
};
