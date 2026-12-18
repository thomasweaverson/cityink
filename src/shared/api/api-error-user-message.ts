import type { ApiError } from "./api-error";

const MAX_VALIDATION_ISSUES = 3;
const DEFAULT_MESSAGE = "Request could not be completed.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function extractValidationIssueMessages(details: unknown): string[] {
  if (!isRecord(details) || !Array.isArray(details.issues)) {
    return [];
  }

  const messages: string[] = [];

  for (const issue of details.issues) {
    if (!isRecord(issue)) {
      continue;
    }

    const message = typeof issue.message === "string" ? issue.message.trim() : "";

    if (message.length === 0 || messages.includes(message)) {
      continue;
    }

    messages.push(message);
  }

  if (messages.length <= MAX_VALIDATION_ISSUES) {
    return messages;
  }

  const visible = messages.slice(0, MAX_VALIDATION_ISSUES);
  visible.push(`and ${messages.length - MAX_VALIDATION_ISSUES} more`);

  return visible;
}

function formatValidationMessage(error: ApiError): string {
  const base = error.message.trim() || "Invalid request.";
  const issues = extractValidationIssueMessages(error.details);

  if (issues.length === 0) {
    return base;
  }

  return `${base}: ${issues.join("; ")}`;
}

export function getApiErrorUserMessage(error: ApiError): string {
  const code = error.code;
  const message = error.message.trim();

  if (code === "NETWORK_ERROR") {
    return "Unable to reach the server. Make sure the backend is running and check your connection.";
  }

  if (code === "TIMEOUT_ERROR") {
    return "The server did not respond in time. Please try again.";
  }

  if (code === "INVALID_ORIGIN") {
    return "This website address is not allowed to use authentication. Check FRONTEND_URL in the backend configuration.";
  }

  if (code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
    return "An account with this email already exists. Try signing in.";
  }

  if (code === "PASSWORD_TOO_SHORT") {
    return "Password must be at least 8 characters.";
  }

  if (code === "PASSWORD_TOO_LONG") {
    return "Password must not exceed 128 characters.";
  }

  if (code === "INVALID_EMAIL") {
    return "Enter a valid email address.";
  }

  if (code === "INVALID_EMAIL_OR_PASSWORD") {
    return "Invalid email or password.";
  }

  if (code === "UNAUTHORIZED" || error.status === 401) {
    return "Your session has expired. Please sign in again.";
  }

  if (code === "MAP_NOT_FOUND") {
    return "Your map could not be found.";
  }

  if (code === "MAP_ALREADY_EXISTS") {
    return "A map already exists for this account.";
  }

  if (code === "OBJECT_NOT_FOUND") {
    return "This map object no longer exists.";
  }

  if (code === "PAYLOAD_TOO_LARGE" || error.status === 413) {
    return "The request is too large to save. Reduce the object size or properties and try again.";
  }

  if (code === "UNSUPPORTED_MEDIA_TYPE" || error.status === 415) {
    return "The server does not support this request format.";
  }

  if (code === "TOO_MANY_REQUESTS" || error.status === 429) {
    return "Too many requests. Please wait a minute and try again.";
  }

  if (error.status >= 500) {
    return "The server encountered an error. The backend or database may be unavailable. Please try again later.";
  }

  if (code === "VALIDATION_ERROR") {
    return formatValidationMessage(error);
  }

  if (error.status === 403) {
    return "You do not have permission to perform this action.";
  }

  if (error.status === 404) {
    return message || "The requested resource was not found.";
  }

  if (error.status === 400) {
    return message || "Invalid request.";
  }

  if (error.status === 409) {
    return message || "Conflict. Please refresh the page and try again.";
  }

  if (error.status === 422) {
    return message || "The submitted data could not be processed.";
  }

  if (error.status === 0) {
    return message || "Unexpected error occurred. Please try again.";
  }

  return message || DEFAULT_MESSAGE;
}
