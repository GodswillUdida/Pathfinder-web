import type { SessionUser } from "./domain";
import type { ApiResponse } from "./api";

/** @deprecated Use SessionUser. Kept for existing UI imports. */
export type User = SessionUser & { avatar?: string };

export interface AuthTokens {
  accessToken: string;
}
  
export interface LoginResponse {
  success: boolean;
  accessToken: string;
  user: User;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: {
    total: number;
    limit: number;
    offset: number;
    pages: number;
    hasMore: boolean;
  };
}

export interface ApiError {
  success: false;
  message?: string;
  errors?: Record<string, string[]>;
  status?: number;
}

// Canonical backend-aligned domain models and enums.
export type * from "./domain";

export type * from "./api";
export type * from "./intake";
export type * from "./catalog";
