import type { ApiError } from "../../../shared/api/api-error";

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

  if (error.code === "PASSWORD_TOO_SHORT" || error.code === "PASSWORD_TOO_LONG") {
    return { field: "password", message: error.message };
  }

  if (
    mode === "login" &&
    (error.code === "INVALID_EMAIL_OR_PASSWORD" || error.status === 401)
  ) {
    return { message: "Invalid email or password." };
  }

  if (error.status === 429) {
    return { message: "Too many attempts. Please wait a minute and try again." };
  }

  return { message: error.message };
}
