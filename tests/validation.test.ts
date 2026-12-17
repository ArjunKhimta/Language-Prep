import { describe, expect, it } from "vitest";
import { answerSchema, loginSchema, onboardingSchema, signupSchema } from "@/lib/validation";

describe("signup input", () => {
  const valid = { email: "  Anna@Example.COM ", password: "password1", name: " Anna " };

  it("trims and lower-cases the email and trims the name", () => {
    expect(signupSchema.parse(valid)).toEqual({ email: "anna@example.com", password: "password1", name: "Anna" });
  });

  it("rejects bad emails, short passwords and empty names", () => {
    expect(signupSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
    expect(signupSchema.safeParse({ ...valid, password: "short" }).success).toBe(false);
    expect(signupSchema.safeParse({ ...valid, name: "   " }).success).toBe(false);
    expect(signupSchema.safeParse({ ...valid, name: "x".repeat(51) }).success).toBe(false);
  });

  it("limits passwords to bcrypt's 72 bytes, counting bytes not characters", () => {
    expect(signupSchema.safeParse({ ...valid, password: "a".repeat(72) }).success).toBe(true);
    expect(signupSchema.safeParse({ ...valid, password: "a".repeat(73) }).success).toBe(false);
    // "ü" is 2 bytes in UTF-8, so 37 of them is 74 bytes.
    expect(signupSchema.safeParse({ ...valid, password: "ü".repeat(37) }).success).toBe(false);
  });
});

describe("login input", () => {
  it("normalises the email the same way as signup", () => {
    expect(loginSchema.parse({ email: "DEMO@langprep.app", password: "x" }).email).toBe("demo@langprep.app");
  });
});

describe("onboarding input", () => {
  const valid = { courseId: "de", dailyXpGoal: 20, timeZone: "Europe/Berlin" };

  it("accepts the four daily goal options", () => {
    for (const dailyXpGoal of [10, 20, 30, 50]) {
      expect(onboardingSchema.safeParse({ ...valid, dailyXpGoal }).success).toBe(true);
    }
  });

  it("rejects other goals", () => {
    for (const dailyXpGoal of [0, 15, 100, "20"]) {
      expect(onboardingSchema.safeParse({ ...valid, dailyXpGoal }).success).toBe(false);
    }
  });

  it("accepts real IANA time zones and rejects made-up ones", () => {
    expect(onboardingSchema.safeParse({ ...valid, timeZone: "America/Los_Angeles" }).success).toBe(true);
    expect(onboardingSchema.safeParse({ ...valid, timeZone: "Pacific/Auckland" }).success).toBe(true);
    expect(onboardingSchema.safeParse({ ...valid, timeZone: "Mars/Olympus_Mons" }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...valid, timeZone: "" }).success).toBe(false);
  });
});

describe("onboarding error messages", () => {
  it("says which daily goals are allowed", () => {
    const result = onboardingSchema.safeParse({ courseId: "de", dailyXpGoal: 15, timeZone: "Europe/Berlin" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Daily goal must be one of 10, 20, 30, 50 XP");
  });
});

describe("answer input", () => {
  it("accepts text or a list of words", () => {
    expect(answerSchema.safeParse({ exerciseId: "de-u1-l1-e1", answer: "Guten Morgen" }).success).toBe(true);
    expect(answerSchema.safeParse({ exerciseId: "de-u1-l1-e3", answer: ["Ich", "heiße", "Anna"] }).success).toBe(true);
  });

  it("rejects empty, too long or wrongly shaped answers", () => {
    expect(answerSchema.safeParse({ exerciseId: "x", answer: "   " }).success).toBe(false);
    expect(answerSchema.safeParse({ exerciseId: "x", answer: "a".repeat(201) }).success).toBe(false);
    expect(answerSchema.safeParse({ exerciseId: "x", answer: [] }).success).toBe(false);
    expect(answerSchema.safeParse({ exerciseId: "x", answer: Array(21).fill("ja") }).success).toBe(false);
    expect(answerSchema.safeParse({ exerciseId: "x", answer: 5 }).success).toBe(false);
    expect(answerSchema.safeParse({ answer: "ja" }).success).toBe(false);
  });
});
