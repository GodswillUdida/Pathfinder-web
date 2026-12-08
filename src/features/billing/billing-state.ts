import type { OrderSummary } from "./api";

export type CheckoutOrderStateInput =
  Pick<OrderSummary, "status" | "isFreeOrder"> & {
    payments?: Array<Pick<OrderSummary["payments"][number], "status">>;
    expiresAt?: OrderSummary["expiresAt"];
  };

export type CheckoutOrderState =
  | "paid"
  | "refunded"
  | "failed"
  | "expired"
  | "free"
  | "payment-pending"
  | "payment-required";

/** Payment state is derived from the server-created order, never cart totals. */
export function getCheckoutOrderState(order: CheckoutOrderStateInput, now = Date.now()): CheckoutOrderState {
  if (order.status === "PAID") return "paid";
  if (order.status === "REFUNDED") return "refunded";
  if (order.status === "FAILED") return "failed";
  if (order.status === "PENDING" && order.expiresAt && Date.parse(order.expiresAt) <= now) return "expired";
  if (order.isFreeOrder) return "free";
  if (order.payments?.some((payment) => payment.status === "PENDING")) {
    return "payment-pending";
  }
  return "payment-required";
}

export interface OrderCourseItem {
  pricing?: { course?: { id?: string } } | null;
  includesCourseAccess?: boolean | null;
  includedCourseIds?: string[] | null;
}

export interface EnrollmentAccessRecord {
  courseId: string;
  hasAccess: boolean;
}

/** Collects only course entitlements represented by this order. */
export function getExpectedCourseIds(items: readonly OrderCourseItem[]): string[] {
  const ids = new Set<string>();
  for (const item of items) {
    const directCourseId = item.pricing?.course?.id;
    if (directCourseId) ids.add(directCourseId);
    if (item.includesCourseAccess) {
      for (const courseId of item.includedCourseIds ?? []) ids.add(courseId);
    }
  }
  return [...ids];
}

/**
 * Cohort membership and StudentProfile status are deliberately not inputs.
 * Only the backend's enrollment hasAccess value grants learner course access.
 */
export function hasExpectedCourseAccess(
  expectedCourseIds: readonly string[],
  enrollments: readonly EnrollmentAccessRecord[],
): boolean {
  if (expectedCourseIds.length === 0) return false;
  const accessible = new Set(
    enrollments.filter((enrollment) => enrollment.hasAccess).map((enrollment) => enrollment.courseId),
  );
  return expectedCourseIds.every((courseId) => accessible.has(courseId));
}

export function getCheckoutFingerprint(pricingIds: readonly string[]): string {
  return [...pricingIds].sort().join(":");
}

export interface CheckoutSessionKey {
  fingerprint: string;
  idempotencyKey: string;
  orderId?: string;
}

/** Reuses an idempotency key for the same checkout basket, including refreshes. */
export function getOrCreateCheckoutSession(
  existing: CheckoutSessionKey | null,
  fingerprint: string,
  createKey: () => string,
): CheckoutSessionKey {
  if (existing?.fingerprint === fingerprint) return existing;
  return { fingerprint, idempotencyKey: createKey() };
}

/** The current public cart supports one unit per course pricing option. */
export function buildCreateOrderItems(pricingIds: readonly string[]): Array<{ pricingId: string; quantity: 1 }> {
  return pricingIds.map((pricingId) => ({ pricingId, quantity: 1 as const }));
}
