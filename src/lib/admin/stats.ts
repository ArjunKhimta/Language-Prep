// How each exercise is doing with real learners, for the admin panel. Pure
// functions over grouped counts; the queries are in src/lib/admin/content.ts.

export type ExerciseStats = {
  /** Answers given in lessons (skips left out). */
  answered: number;
  correct: number;
  /** Share right, 0–1, or null before anyone has answered. */
  rightRate: number | null;
  /** Learners who have it in their review queue now. */
  inReview: number;
};

export const EMPTY_STATS: ExerciseStats = { answered: 0, correct: 0, rightRate: null, inReview: 0 };

export function exerciseStats(
  answers: { exerciseId: string; correct: boolean; count: number }[],
  reviews: { exerciseId: string; count: number }[],
): Map<string, ExerciseStats> {
  const stats = new Map<string, ExerciseStats>();
  const get = (id: string) => stats.get(id) ?? { ...EMPTY_STATS };
  for (const row of answers) {
    const s = get(row.exerciseId);
    s.answered += row.count;
    if (row.correct) s.correct += row.count;
    stats.set(row.exerciseId, s);
  }
  for (const row of reviews) {
    const s = get(row.exerciseId);
    s.inReview += row.count;
    stats.set(row.exerciseId, s);
  }
  for (const s of stats.values()) s.rightRate = s.answered > 0 ? s.correct / s.answered : null;
  return stats;
}

/** The exercises learners get wrong most, worst first. Only ones answered at least `minAnswers` times. */
export function mostMissed<T extends { id: string }>(exercises: T[], stats: Map<string, ExerciseStats>, limit = 5, minAnswers = 1) {
  return exercises
    .map((exercise) => ({ exercise, stats: stats.get(exercise.id) ?? EMPTY_STATS }))
    .filter(({ stats: s }) => s.answered >= minAnswers && s.rightRate !== null && s.rightRate < 1)
    .sort((a, b) => a.stats.rightRate! - b.stats.rightRate! || b.stats.answered - a.stats.answered)
    .slice(0, limit);
}
