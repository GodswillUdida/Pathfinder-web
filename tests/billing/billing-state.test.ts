import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCreateOrderItems,
  getCheckoutFingerprint,
  getCheckoutOrderState,
  getOrCreateCheckoutSession,
  getExpectedCourseIds,
  hasExpectedCourseAccess,
} from "../../src/features/billing/billing-state.ts";

test("server order state distinguishes free, paid, pending, failed and refunded", () => {
  assert.equal(getCheckoutOrderState({ status: "PENDING", isFreeOrder: true }), "free");
  assert.equal(getCheckoutOrderState({ status: "PENDING", isFreeOrder: false }), "payment-required");
  assert.equal(getCheckoutOrderState({ status: "PENDING", isFreeOrder: false, payments: [{ status: "PENDING" }] }), "payment-pending");
  assert.equal(getCheckoutOrderState({ status: "PAID", isFreeOrder: false }), "paid");
  assert.equal(getCheckoutOrderState({ status: "FAILED", isFreeOrder: false }), "failed");
  assert.equal(getCheckoutOrderState({ status: "REFUNDED", isFreeOrder: false }), "refunded");
  assert.equal(getCheckoutOrderState({ status: "PENDING", isFreeOrder: false, expiresAt: "2026-12-08T10:00:00.000Z" }, Date.parse("2026-12-08T10:01:00.000Z")), "expired");
  assert.equal(getCheckoutOrderState({ status: "PENDING", isFreeOrder: false, payments: [{ status: "PENDING" }], expiresAt: "2026-12-08T10:00:00.000Z" }, Date.parse("2026-12-08T10:01:00.000Z")), "expired");
});

test("checkout fingerprint is stable when cart item order changes", () => {
  assert.equal(getCheckoutFingerprint(["pricing-b", "pricing-a"]), getCheckoutFingerprint(["pricing-a", "pricing-b"]));
});

test("order course IDs include direct and explicitly bundled course entitlements", () => {
  assert.deepEqual(
    getExpectedCourseIds([
      { pricing: { course: { id: "course-a" } } },
      { includesCourseAccess: true, includedCourseIds: ["course-b", "course-c"] },
      { includesCourseAccess: false, includedCourseIds: ["course-d"] },
    ]),
    ["course-a", "course-b", "course-c"],
  );
});

test("course access requires active enrollment access for every ordered course", () => {
  const expected = ["course-a", "course-b"];
  assert.equal(hasExpectedCourseAccess(expected, [
    { courseId: "course-a", hasAccess: true },
    { courseId: "course-b", hasAccess: true },
  ]), true);
  assert.equal(hasExpectedCourseAccess(expected, [
    { courseId: "course-a", hasAccess: true },
    { courseId: "course-b", hasAccess: false },
  ]), false);
  assert.equal(hasExpectedCourseAccess(expected, [
    { courseId: "course-a", hasAccess: true },
  ]), false);
  assert.equal(hasExpectedCourseAccess([], []), false);
});

test("order creation reuses the same idempotency key for the same basket", () => {
  const first = getOrCreateCheckoutSession(null, "pricing-a:pricing-b", () => "key-1");
  const retry = getOrCreateCheckoutSession(first, "pricing-a:pricing-b", () => "key-2");
  assert.equal(retry.idempotencyKey, "key-1");
  assert.deepEqual(buildCreateOrderItems(["pricing-a", "pricing-b"]), [
    { pricingId: "pricing-a", quantity: 1 },
    { pricingId: "pricing-b", quantity: 1 },
  ]);
});

test("a changed basket receives a new idempotency key", () => {
  const first = getOrCreateCheckoutSession(null, "pricing-a", () => "key-1");
  const changed = getOrCreateCheckoutSession(first, "pricing-b", () => "key-2");
  assert.equal(changed.idempotencyKey, "key-2");
});
