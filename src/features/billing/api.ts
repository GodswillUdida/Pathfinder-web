import type { ApiResponse } from "@/types";
import { apiClient } from "@/lib/api/client";

export interface CreateOrderItem { pricingId: string; quantity: 1; }
export interface OrderSummary {
  id: string;
  status: "PENDING" | "PAID" | "FAILED" | "EXPIRED" | string;
  totalAmount: string;
  currency: string;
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
  message: string;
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
