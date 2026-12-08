import type { ApiResponse } from "@/types";
import { apiClient } from "@/lib/api/client";

export interface CreateOrderItem {
  pricingId: string;
  quantity: 1;
}

export type OrderStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export interface OrderSummary {
  id: string;
  status: OrderStatus;
  totalAmount: string;
  currency: string;
  isFreeOrder: boolean;
  expiresAt: string | null;
  items: Array<{
    id: string;
    pricingId: string | null;
    cohortOfferId: string | null;
    unitPrice: string;
    quantity: number;
    includesCourseAccess: boolean | null;
    includedCourseIds: string[];
    pricing: {
      id: string;
      name: string | null;
      accessDurationDays: number | null;
      course: { id: string; title: string; slug: string };
    } | null;
    cohortOffer: {
      id: string;
      name: string;
      cohort: { id: string; name: string; startsAt: string; endsAt: string | null };
    } | null;
  }>;
  payments: Array<{
    id: string;
    reference: string;
    status: string;
    gateway: string;
    amount: string;
    createdAt: string;
  }>;
}

export interface InitializePaymentResult {
  requiresPayment: boolean;
  orderId: string;
  paymentLink?: string;
  reference?: string;
}

export interface VerifyPaymentResult {
  success: boolean;
  status: "success" | "pending" | "failed";
  message?: string;
}

export const billingApi = {
  createOrder(items: CreateOrderItem[], idempotencyKey: string): Promise<ApiResponse<OrderSummary>> {
    return apiClient.post<OrderSummary>("/orders", { items }, {
      headers: { "x-idempotency-key": idempotencyKey },
    });
  },
  getOrder(orderId: string): Promise<ApiResponse<OrderSummary>> {
    return apiClient.get<OrderSummary>("/orders/" + encodeURIComponent(orderId));
  },
  initializePaystack(orderId: string): Promise<ApiResponse<InitializePaymentResult>> {
    return apiClient.post<InitializePaymentResult>("/payments/paystack/initialize", { orderId });
  },
  verifyPayment(reference: string): Promise<ApiResponse<VerifyPaymentResult>> {
    return apiClient.get<VerifyPaymentResult>("/payments/verify?reference=" + encodeURIComponent(reference));
  },
} as const;
