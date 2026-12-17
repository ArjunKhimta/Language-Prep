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
};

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
};

/** POST /api/attempts/:attemptId/complete (200) */
export type CompleteResponse = {
  xpEarned: number;
  xp: { correct: number; completion: number; perfectBonus: number };
  accuracy: number;
  correctCount: number;
  totalCount: number;
  nextLessonId: string | null;
};

/** Every error response. `code` is set where the client needs to react differently. */
export type ApiErrorBody = {
  error: string;
  code?: "LOCKED" | "NO_HEARTS" | "ATTEMPT_FINISHED" | "ALREADY_COMPLETED" | "ATTEMPT_FAILED" | "NOT_FINISHED";
  nextHeartAt?: string | null;
  status?: AttemptStatus;
};
