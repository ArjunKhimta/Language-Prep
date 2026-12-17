import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

describe("password hashing", () => {
  it("verifies the right password and rejects a wrong one", async () => {
    const hash = await hashPassword("GermanDemo123");
    expect(hash).not.toContain("GermanDemo123");
    expect(hash).toMatch(/^\$2[aby]\$10\$/); // bcrypt, cost 10
    expect(await verifyPassword("GermanDemo123", hash)).toBe(true);
    expect(await verifyPassword("germandemo123", hash)).toBe(false);
    expect(await verifyPassword("", hash)).toBe(false);
  });

  it("salts each hash", async () => {
    const [a, b] = await Promise.all([hashPassword("same-password"), hashPassword("same-password")]);
    expect(a).not.toBe(b);
  });
});
