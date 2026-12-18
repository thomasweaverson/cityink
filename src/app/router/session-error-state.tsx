import { Button } from "../../shared/ui/button";
import { PageStatus } from "../../shared/ui/page-status";
import { toApiError } from "../../shared/api/api-error";
import { getApiErrorUserMessage } from "../../shared/api/api-error-user-message";

interface SessionErrorStateProps {
  error: unknown;
  isRetrying: boolean;
  onRetry: () => void;
}

export function SessionErrorState({
  error,
  isRetrying,
  onRetry,
}: SessionErrorStateProps) {
  return (
    <PageStatus
      title="Unable to verify your session"
      description={getApiErrorUserMessage(toApiError(error))}
      action={
        <Button onClick={onRetry} isLoading={isRetrying}>
          Try again
        </Button>
      }
    />
  );
}
