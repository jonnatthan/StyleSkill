import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword, signSession, verifySession } from "@/lib/auth";

describe("auth utilities", () => {
  it("hashes and verifies passwords safely", () => {
    const hash = hashPassword("salon2026");
    expect(hash).toContain(":");
    expect(verifyPassword("salon2026", hash)).toBe(true);
    expect(verifyPassword("wrongpass", hash)).toBe(false);
  });

  it("signs and verifies HMAC session tokens", () => {
    const token = signSession({
      userId: "u1",
      businessId: "b1",
      email: "admin@salonaura.com",
      name: "Elena Morales",
      role: "OWNER",
    });

    const decoded = verifySession(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.businessId).toBe("b1");
    expect(decoded?.email).toBe("admin@salonaura.com");

    const tampered = `${token}x`;
    expect(verifySession(tampered)).toBeNull();
  });

  it("rejects expired tokens", () => {
    const token = signSession(
      {
        userId: "u1",
        businessId: "b1",
        email: "admin@salonaura.com",
        name: "Elena",
        role: "OWNER",
      },
      -10
    );
    expect(verifySession(token)).toBeNull();
  });
});
