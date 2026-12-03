import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { consumeAuthAttempt, getClientIp } from "@/lib/auth/rate-limit";

describe("getClientIp", () => {
  it("prefers cf-connecting-ip, then x-real-ip, then the first x-forwarded-for entry", () => {
    expect(getClientIp(new Headers({
      "cf-connecting-ip": "1.1.1.1",
      "x-real-ip": "2.2.2.2",
      "x-forwarded-for": "3.3.3.3"
    }))).toBe("1.1.1.1");
    expect(getClientIp(new Headers({ "x-real-ip": "2.2.2.2", "x-forwarded-for": "3.3.3.3" }))).toBe("2.2.2.2");
    expect(getClientIp(new Headers({ "x-forwarded-for": "3.3.3.3, 4.4.4.4" }))).toBe("3.3.3.3");
  });

  it("reads plain header records used by NextAuth", () => {
    expect(getClientIp({ "x-real-ip": "5.5.5.5" })).toBe("5.5.5.5");
    expect(getClientIp({ "x-forwarded-for": ["6.6.6.6"] })).toBe("6.6.6.6");
  });

  it("falls back to unknown", () => {
    expect(getClientIp(undefined)).toBe("unknown");
    expect(getClientIp(new Headers())).toBe("unknown");
  });
});

describe("consumeAuthAttempt", () => {
  it("limits login attempts per email", () => {
    const email = `${randomUUID()}@example.com`;
    for (let attempt = 0; attempt < 10; attempt += 1) {
      expect(consumeAuthAttempt("login", randomUUID(), email).allowed).toBe(true);
    }
    expect(consumeAuthAttempt("login", randomUUID(), email).allowed).toBe(false);
  });

  it("limits login attempts per IP across different emails", () => {
    const ip = randomUUID();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      expect(consumeAuthAttempt("login", ip, `${randomUUID()}@example.com`).allowed).toBe(true);
    }
    expect(consumeAuthAttempt("login", ip, `${randomUUID()}@example.com`).allowed).toBe(false);
  });

  it("limits registrations per IP", () => {
    const ip = randomUUID();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect(consumeAuthAttempt("register", ip).allowed).toBe(true);
    }
    const blocked = consumeAuthAttempt("register", ip);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBeGreaterThan(0);
  });

  it("keeps separate counters per attempt kind", () => {
    const ip = randomUUID();
    for (let attempt = 0; attempt < 5; attempt += 1) consumeAuthAttempt("register", ip);
    expect(consumeAuthAttempt("password-reset", ip, `${randomUUID()}@example.com`).allowed).toBe(true);
  });
});
