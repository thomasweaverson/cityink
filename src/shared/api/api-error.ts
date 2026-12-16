import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";

export interface ApiError {
  status: number;
  code: string;
  message: string;
  details?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fallbackCode(status: number): string {
  if (status === 400) return "BAD_REQUEST";
  if (status === 401) return "UNAUTHORIZED";
  if (status === 403) return "FORBIDDEN";
  if (status === 404) return "NOT_FOUND";
  if (status === 409) return "CONFLICT";
  if (status === 413) return "PAYLOAD_TOO_LARGE";
  if (status === 429) return "TOO_MANY_REQUESTS";
  if (status >= 500) return "INTERNAL_ERROR";
  return "REQUEST_ERROR";
}

function fallbackMessage(status: number): string {
  if (status === 400) return "Invalid request";
  if (status === 401) return "Authentication required";
  if (status === 403) return "You do not have permission to perform this action";
  if (status === 404) return "Resource not found";
  if (status === 409) return "Conflict";
  if (status === 413) return "Request data is too large";
  if (status === 429) return "Too many requests. Please try again later.";
  if (status >= 500) return "Server error. Please try again later.";
  return "Request could not be completed";
}

function extractErrorData(status: number, data: unknown): ApiError {
  let code = fallbackCode(status);
  let message = fallbackMessage(status);
  let details: unknown;

  if (isRecord(data)) {
    const nestedError = data.error;

    if (isRecord(nestedError)) {
      if (typeof nestedError.code === "string") code = nestedError.code;
      if (typeof nestedError.message === "string") message = nestedError.message;
      if (nestedError.details !== undefined) details = nestedError.details;
    } else {
      if (typeof data.code === "string") code = data.code;
      if (typeof data.message === "string") message = data.message;
    }
  }

  return details !== undefined ? { status, code, message, details } : { status, code, message };
}

export function normalizeFetchError(error: FetchBaseQueryError): ApiError {
  if (typeof error.status === "number") {
    return extractErrorData(error.status, error.data);
  }

  if (error.status === "FETCH_ERROR") {
    return {
      status: 0,
      code: "NETWORK_ERROR",
      message: "Unable to reach the server. Check your connection and try again.",
    };
  }

  if (error.status === "TIMEOUT_ERROR") {
    return {
      status: 0,
      code: "TIMEOUT_ERROR",
      message: "The server did not respond in time. Please try again.",
    };
  }

  if (error.status === "PARSING_ERROR") {
    const status = error.originalStatus >= 400 ? error.originalStatus : 500;
    return {
      status,
      code: fallbackCode(status),
      message: fallbackMessage(status),
    };
  }

  return {
    status: 0,
    code: "UNKNOWN_ERROR",
    message: "Unexpected error occurred. Please try again.",
  };
}

export function isApiError(error: unknown): error is ApiError {
  return (
    isRecord(error) &&
    typeof error.status === "number" &&
    typeof error.code === "string" &&
    typeof error.message === "string"
  );
}

const DEFAULT_ERROR_MESSAGE = "Unexpected error occurred. Please try again.";

export function toApiError(
  error: unknown,
  fallbackMessage = DEFAULT_ERROR_MESSAGE,
): ApiError {
  if (isApiError(error)) {
    return error;
  }

  return {
    status: 0,
    code: "UNKNOWN_ERROR",
    message: fallbackMessage,
  };
}

export function getApiErrorMessage(error: unknown): string {
  if (isApiError(error)) return error.message;
  if (error instanceof Error) return error.message;
  return DEFAULT_ERROR_MESSAGE;
}
