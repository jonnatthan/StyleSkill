import { describe, it, expect } from "vitest";
import { calculateNextPaidUntil, evaluateSubscription } from "@/lib/subscription";

describe("subscription engine", () => {
  const fixedNow = new Date("2026-12-15T12:00:00Z");

  it("allows lifetime free salons indefinitely without dates", () => {
    const res = evaluateSubscription(
      {
        isActive: true,
        isLifetimeFree: true,
        subscriptionStatus: "LIFETIME_FREE",
        trialEndsAt: null,
        paidUntil: null,
      },
      fixedNow
    );

    expect(res.effectiveStatus).toBe("LIFETIME_FREE");
    expect(res.isAccessAllowed).toBe(true);
    expect(res.isLifetimeFree).toBe(true);
    expect(res.daysRemaining).toBeNull();
  });

  it("allows active 14-day trial and computes days remaining", () => {
    const trialEnd = new Date(fixedNow.getTime() + 14 * 24 * 60 * 60 * 1000);
    const res = evaluateSubscription(
      {
        isActive: true,
        isLifetimeFree: false,
        subscriptionStatus: "TRIAL",
        trialEndsAt: trialEnd,
        paidUntil: null,
      },
      fixedNow
    );

    expect(res.effectiveStatus).toBe("TRIAL");
    expect(res.isAccessAllowed).toBe(true);
    expect(res.daysRemaining).toBe(14);
  });

  it("blocks access when 14-day trial expired without payment", () => {
    const pastTrial = new Date(fixedNow.getTime() - 2 * 60 * 60 * 1000);
    const res = evaluateSubscription(
      {
        isActive: true,
        isLifetimeFree: false,
        subscriptionStatus: "TRIAL",
        trialEndsAt: pastTrial,
        paidUntil: null,
      },
      fixedNow
    );

    expect(res.effectiveStatus).toBe("EXPIRED");
    expect(res.isAccessAllowed).toBe(false);
    expect(res.daysRemaining).toBe(0);
  });

  it("allows active monthly plan and blocks expired monthly plan", () => {
    const futurePaid = new Date(fixedNow.getTime() + 10 * 24 * 60 * 60 * 1000);
    const active = evaluateSubscription(
      {
        isActive: true,
        isLifetimeFree: false,
        subscriptionStatus: "ACTIVE",
        trialEndsAt: null,
        paidUntil: futurePaid,
      },
      fixedNow
    );
    expect(active.effectiveStatus).toBe("ACTIVE");
    expect(active.isAccessAllowed).toBe(true);
    expect(active.daysRemaining).toBe(10);

    const pastPaid = new Date(fixedNow.getTime() - 24 * 60 * 60 * 1000);
    const expired = evaluateSubscription(
      {
        isActive: true,
        isLifetimeFree: false,
        subscriptionStatus: "ACTIVE",
        trialEndsAt: null,
        paidUntil: pastPaid,
      },
      fixedNow
    );
    expect(expired.effectiveStatus).toBe("EXPIRED");
    expect(expired.isAccessAllowed).toBe(false);
  });

  it("blocks suspended salons immediately", () => {
    const futurePaid = new Date(fixedNow.getTime() + 20 * 24 * 60 * 60 * 1000);
    const res = evaluateSubscription(
      {
        isActive: true,
        isLifetimeFree: false,
        subscriptionStatus: "SUSPENDED",
        trialEndsAt: null,
        paidUntil: futurePaid,
      },
      fixedNow
    );

    expect(res.effectiveStatus).toBe("SUSPENDED");
    expect(res.isAccessAllowed).toBe(false);
  });

  it("calculates next paidUntil preserving remaining active days", () => {
    const fiveDaysAhead = new Date(fixedNow.getTime() + 5 * 24 * 60 * 60 * 1000);
    const extended = calculateNextPaidUntil(fiveDaysAhead, 1, fixedNow);
    const diffDays = Math.round((extended.getTime() - fixedNow.getTime()) / (24 * 60 * 60 * 1000));
    expect(diffDays).toBe(35);

    const fromNow = calculateNextPaidUntil(null, 2, fixedNow);
    const fromNowDays = Math.round((fromNow.getTime() - fixedNow.getTime()) / (24 * 60 * 60 * 1000));
    expect(fromNowDays).toBe(60);
  });
});
