import type { Role, SessionUser } from "./domain";

/** @deprecated Use SessionUser. Kept for existing UI imports. */
export type User = SessionUser & { avatar?: string };

export interface AuthTokens {
  accessToken: string;
}
  
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?:    T;
  message?: string;
  meta?:   Record<string, unknown>;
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
