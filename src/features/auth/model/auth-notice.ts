export const SESSION_EXPIRED_NOTICE = "Your session has expired. Please sign in again.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function createAuthNoticeState(notice: string): { authNotice: string } {
  return { authNotice: notice };
}

export function readAuthNotice(state: unknown): string | null {
  if (!isRecord(state)) {
    return null;
  }

  const notice = state.authNotice;

  if (typeof notice !== "string") {
    return null;
  }

  const trimmed = notice.trim();
  return trimmed.length > 0 ? trimmed : null;
}
