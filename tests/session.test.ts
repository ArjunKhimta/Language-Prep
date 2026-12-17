import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SESSION_MAX_AGE_SECONDS, signSession, verifySession } from "@/lib/auth/session";

const SECRET = "test-secret-that-is-at-least-32-characters-long";

describe("session token", () => {
  beforeEach(() => {
    process.env.AUTH_SECRET = SECRET;
  });
  afterEach(() => {
    process.env.AUTH_SECRET = SECRET;
  });

  it("round-trips the user id and onboarding flag", async () => {
    const token = await signSession({ userId: "user_1", onboarded: true });
    expect(await verifySession(token)).toEqual({ userId: "user_1", onboarded: true });

    const fresh = await signSession({ userId: "user_2", onboarded: false });
    expect(await verifySession(fresh)).toEqual({ userId: "user_2", onboarded: false });
  });

  it("rejects a missing or malformed token", async () => {
    expect(await verifySession(undefined)).toBeNull();
    expect(await verifySession("")).toBeNull();
    expect(await verifySession("not.a.token")).toBeNull();
  });

  it("rejects a token whose payload was changed", async () => {
    const token = await signSession({ userId: "user_1", onboarded: false });
    const [header, , signature] = token.split(".");
    const forgedPayload = Buffer.from(JSON.stringify({ sub: "admin", onb: true })).toString("base64url");
    expect(await verifySession(`${header}.${forgedPayload}.${signature}`)).toBeNull();
  });

  it("rejects a token signed with a different secret", async () => {
    process.env.AUTH_SECRET = "another-secret-that-is-at-least-32-characters";
    const token = await signSession({ userId: "user_1", onboarded: true });
    process.env.AUTH_SECRET = SECRET;
    expect(await verifySession(token)).toBeNull();
  });

  it("is valid for 7 days and no longer", async () => {
    const issued = new Date("2026-01-01T12:00:00Z");
    const token = await signSession({ userId: "user_1", onboarded: true }, issued);

    const justBefore = new Date(issued.getTime() + (SESSION_MAX_AGE_SECONDS - 60) * 1000);
    const justAfter = new Date(issued.getTime() + (SESSION_MAX_AGE_SECONDS + 60) * 1000);
    expect(await verifySession(token, justBefore)).not.toBeNull();
    expect(await verifySession(token, justAfter)).toBeNull();
  });

  it("refuses to sign with a missing or short secret", async () => {
    process.env.AUTH_SECRET = "too-short";
    await expect(signSession({ userId: "user_1", onboarded: true })).rejects.toThrow(/AUTH_SECRET/);
    delete process.env.AUTH_SECRET;
    await expect(signSession({ userId: "user_1", onboarded: true })).rejects.toThrow(/AUTH_SECRET/);
  });
});
