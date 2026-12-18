import type { ApiError } from "../../../shared/api/api-error";
import { getApiErrorUserMessage } from "../../../shared/api/api-error-user-message";

export interface AuthErrorPresentation {
  field?: "email" | "password";
  message: string;
}

export function presentAuthError(
  error: ApiError,
  mode: "login" | "register",
): AuthErrorPresentation {
  if (mode === "register" && error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
    return {
      field: "email",
      message: "An account with this email already exists. Try signing in.",
    };
  }

  if (error.code === "PASSWORD_TOO_SHORT") {
    return { field: "password", message: "Password must be at least 8 characters." };
  }

  if (error.code === "PASSWORD_TOO_LONG") {
    return { field: "password", message: "Password must not exceed 128 characters." };
  }

  if (
    error.code === "INVALID_EMAIL" ||
    (error.code === "VALIDATION_ERROR" && error.message.toLowerCase().includes("email"))
  ) {
    return { field: "email", message: "Enter a valid email address." };
  }

  if (
    mode === "login" &&
    (error.code === "INVALID_EMAIL_OR_PASSWORD" || error.status === 401)
  ) {
    return { message: "Invalid email or password." };
  }

  if (error.status === 429 || error.code === "TOO_MANY_REQUESTS") {
    return { message: "Too many attempts. Please wait a minute and try again." };
  }

  return { message: getApiErrorUserMessage(error) };
}
