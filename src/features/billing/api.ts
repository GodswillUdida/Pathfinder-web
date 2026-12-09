import type { ApiResponse } from "@/types";
import type {
  CreateOrderItemRequest,
  CreateOrderResponse,
  OrderDetailApiResponse,
  OrderDetailResponse,
  OrderListResponse,
  OrderListItemResponse,
} from "@/types/api";
import type { PaymentStatus } from "@/types/domain";
import { apiClient } from "@/lib/api/client";

/** Backwards-compatible aliases; canonical contracts live in @/types/api. */
export type CreateOrderItem = CreateOrderItemRequest;
export type OrderStatus = PaymentStatus;
export type OrderSummary = OrderDetailResponse;

export interface ListMyOrdersParams {
  limit?: number;
  offset?: number;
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
  listMine(params: ListMyOrdersParams = {}): Promise<OrderListResponse> {
    const query = new URLSearchParams({
      limit: String(params.limit ?? 20),
      offset: String(params.offset ?? 0),
    });

    return apiClient.get<OrderListItemResponse[]>(
      "/orders?" + query.toString(),
    ) as Promise<OrderListResponse>;
  },

  createOrder(
    items: CreateOrderItem[],
    idempotencyKey: string,
  ): Promise<CreateOrderResponse> {
    return apiClient.post<OrderDetailResponse>(
      "/orders",
      { items },
      { headers: { "x-idempotency-key": idempotencyKey } },
    ) as Promise<CreateOrderResponse>;
  },

  getOrder(orderId: string): Promise<OrderDetailApiResponse> {
    return apiClient.get<OrderDetailResponse>(
      "/orders/" + encodeURIComponent(orderId),
    ) as Promise<OrderDetailApiResponse>;
  },

  initializePaystack(orderId: string): Promise<ApiResponse<InitializePaymentResult>> {
    return apiClient.post<InitializePaymentResult>(
      "/payments/paystack/initialize",
      { orderId },
    );
  },

  verifyPayment(reference: string): Promise<ApiResponse<VerifyPaymentResult>> {
    return apiClient.get<VerifyPaymentResult>(
      "/payments/verify?reference=" + encodeURIComponent(reference),
    );
  },
} as const;
