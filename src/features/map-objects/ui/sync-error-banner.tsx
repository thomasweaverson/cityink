import { AlertCircle, RefreshCw } from "lucide-react";
import { useAppSelector } from "../../../app/store/hooks";
import { Button } from "../../../shared/ui/button";
import {
  selectSyncErrorCount,
  selectSyncErrorMessage,
} from "../model/sync-slice";
import styles from "./sync-error-banner.module.css";

interface SyncErrorBannerProps {
  onRetry: () => void;
}

export function SyncErrorBanner({ onRetry }: SyncErrorBannerProps) {
  const errorCount = useAppSelector(selectSyncErrorCount);
  const errorMessage = useAppSelector(selectSyncErrorMessage);

  if (errorCount === 0) {
    return null;
  }

  const title =
    errorCount === 1
      ? "Changes could not be saved"
      : `${errorCount} changes could not be saved`;

  return (
    <div className={styles.banner} role="alert">
      <AlertCircle size={18} className={styles.icon} aria-hidden="true" />
      <div className={styles.text}>
        <strong>{title}</strong>
        {errorMessage ? (
          <span className={styles.message}>{errorMessage}</span>
        ) : null}
      </div>
      <Button
        variant="secondary"
        size="sm"
        className={styles.retryButton}
        onClick={onRetry}
      >
        <RefreshCw size={14} aria-hidden="true" />
        Retry
      </Button>
    </div>
  );
}
