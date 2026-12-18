import { z } from "zod";
import { DAILY_XP_GOALS } from "./goals";

// Request body schemas, shared by the API routes and the unit tests.

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"));

// bcrypt only uses the first 72 bytes of a password, so longer ones are refused
// rather than silently cut short.
const newPassword = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .refine((value) => new TextEncoder().encode(value).length <= 72, {
    message: "Password is too long (72 bytes at most)",
  });

export const signupSchema = z.object({
  email,
  password: newPassword,
  name: z.string().trim().min(1, "Enter your name").max(50, "Name is too long (50 characters at most)"),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
});

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export const onboardingSchema = z.object({
  courseId: z.string().min(1),
  dailyXpGoal: z.union(
    DAILY_XP_GOALS.map((goal) => z.literal(goal)),
    { error: `Daily goal must be one of ${DAILY_XP_GOALS.join(", ")} XP` },
  ),
  timeZone: z.string().min(1).max(64).refine(isValidTimeZone, { message: "Unknown time zone" }),
});

// One answer: a string for multiple choice, fill in the blank and listening,
// or the chosen words in order for a word bank.
const givenAnswer = z.union(
  [
    z.string().trim().min(1, "Type or choose an answer first").max(200, "That answer is too long"),
    z.array(z.string().min(1).max(40)).min(1, "Choose some words first").max(20, "That answer is too long"),
  ],
  { error: "Answer must be text or a list of words" },
);

/** One exercise and the learner's answer. */
const answerFields = z.object({
  exerciseId: z.string().min(1).max(100),
  answer: givenAnswer,
});

/**
 * A lesson answer: `{ exerciseId, answer }`, or `{ exerciseId, skip: true }` for
 * "Can't speak now" on a speaking exercise (DECISIONS.md §5, §8).
 */
export const answerSchema = z.union([
  answerFields.strict(),
  z.object({ exerciseId: z.string().min(1).max(100), skip: z.literal(true) }).strict(),
], { error: "Send an answer, or skip: true for a speaking exercise" });

/** A hint for one exercise in a lesson attempt. */
export const hintSchema = z.object({ exerciseId: z.string().min(1).max(100) });

/** "Explain my mistake": the exercise and the wrong answer, in the same shape as a lesson answer. */
export const explainSchema = answerFields;

/** A review answer: the item is in the URL, so only the answer is sent. */
export const reviewAnswerSchema = z.object({ answer: givenAnswer });

// ---------- Admin edits (DECISIONS.md §13). The content rules check the rest. ----------

const exerciseFields = {
  prompt: z.string().max(200, "Keep the prompt under 200 characters"),
  data: z.record(z.string(), z.unknown(), { error: "data must be an object" }),
};

/** PATCH /api/admin/lessons/:lessonId */
export const adminLessonSchema = z.object({
  title: z.string().max(80, "Keep the title under 80 characters"),
  xpReward: z.number({ error: "XP reward must be a whole number" }).int("XP reward must be a whole number").min(1, "XP reward is at least 1").max(100, "XP reward is at most 100"),
});

/** PUT /api/admin/exercises/:exerciseId: the type stays as it is. */
export const adminExerciseSchema = z.object(exerciseFields).strict();

/** POST /api/admin/lessons/:lessonId/exercises */
export const adminNewExerciseSchema = z.object({
  type: z.enum(["MULTIPLE_CHOICE", "WORD_BANK", "FILL_BLANK", "LISTENING", "SPEAKING"], { error: "Pick an exercise type" }),
  ...exerciseFields,
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type OnboardingInput = z.infer<typeof onboardingSchema>;
export type AnswerInput = z.infer<typeof answerSchema>;
export type ExplainInput = z.infer<typeof explainSchema>;
export type ReviewAnswerInput = z.infer<typeof reviewAnswerSchema>;
