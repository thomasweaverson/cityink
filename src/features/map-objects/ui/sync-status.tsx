import {
  AlertCircle,
  Check,
  CloudOff,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";
import { useAppSelector } from "../../../app/store/hooks";
import { cx } from "../../../shared/lib/cx";
import {
  selectAggregateSyncStatus,
  selectSkippedUnsupported,
  type AggregateSyncStatus,
} from "../model/sync-slice";
import styles from "./sync-status.module.css";

interface SyncStatusProps {
  onRetry: () => void;
  className?: string;
}

function getSyncLabel(status: AggregateSyncStatus): string {
  if (status === "saved") {
    return "Saved";
  }

  if (status === "saving") {
    return "Saving…";
  }

  return "Processing";
}

export function SyncStatus({ onRetry, className }: SyncStatusProps) {
  const status = useAppSelector(selectAggregateSyncStatus);
  const skippedUnsupported = useAppSelector(selectSkippedUnsupported);
  const label = getSyncLabel(status);

  return (
    <div className={cx(styles.status, className)} data-status={status}>
      {status === "saved" ? (
        <Check size={14} aria-hidden="true" />
      ) : status === "saving" ? (
        <LoaderCircle size={14} aria-hidden="true" />
      ) : status === "error" ? (
        <AlertCircle size={14} aria-hidden="true" />
      ) : (
        <CloudOff size={14} aria-hidden="true" />
      )}
      <span>{label}</span>
      {status === "error" ? (
        <button type="button" className={styles.retryButton} onClick={onRetry}>
          <RefreshCw size={12} aria-hidden="true" />
          Retry
        </button>
      ) : null}
      {skippedUnsupported > 0 ? (
        <span className={styles.warning}>
          {skippedUnsupported} unsupported hidden
        </span>
      ) : null}
    </div>
  );
}
