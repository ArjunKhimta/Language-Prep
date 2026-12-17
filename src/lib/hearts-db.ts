import { db } from "@/lib/db";
import { refillHearts } from "@/lib/game/hearts";

type HeartUser = { id: string; hearts: number; heartsUpdatedAt: Date };

/**
 * Applies the heart refill (src/lib/game/hearts.ts) and saves it if anything
 * changed. The update only applies if nobody else changed the hearts in the
 * meantime; if they did, it reloads and tries again.
 */
export async function refreshHearts(user: HeartUser, now: Date = new Date()) {
  let current = user;
  for (let tries = 0; tries < 3; tries++) {
    const refilled = refillHearts(current, now);
    if (!refilled.changed && refilled.heartsUpdatedAt.getTime() === current.heartsUpdatedAt.getTime()) {
      return refilled;
    }
    const { count } = await db.user.updateMany({
      where: { id: current.id, hearts: current.hearts, heartsUpdatedAt: current.heartsUpdatedAt },
      data: { hearts: refilled.hearts, heartsUpdatedAt: refilled.heartsUpdatedAt },
    });
    if (count === 1) return refilled;
    const fresh = await db.user.findUnique({
      where: { id: current.id },
      select: { id: true, hearts: true, heartsUpdatedAt: true },
    });
    if (!fresh) throw new Error("User no longer exists");
    current = fresh;
  }
  throw new Error("Couldn't update hearts: they kept changing");
}
