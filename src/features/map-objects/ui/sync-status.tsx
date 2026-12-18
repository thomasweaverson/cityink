import {
  AlertCircle,
  CloudCheck,
  CloudCog,
  CloudSync,
  type LucideIcon,
} from "lucide-react";
import { useAppSelector } from "../../../app/store/hooks";
import { cx } from "../../../shared/lib/cx";
import { Tooltip } from "../../../shared/ui/tooltip";
import {
  selectAggregateSyncStatus,
  selectSkippedUnsupported,
  selectSyncErrorMessage,
  type AggregateSyncStatus,
} from "../model/sync-slice";
import styles from "./sync-status.module.css";

interface SyncStatusProps {
  onRetry: () => void;
  className?: string;
}

const SYNC_ICONS: Record<AggregateSyncStatus, LucideIcon> = {
  saved: CloudCheck,
  saving: CloudSync,
  unsaved: CloudCog,
  error: AlertCircle,
};

function getSyncLabel(status: AggregateSyncStatus): string {
  if (status === "saved") {
    return "Saved";
  }

  if (status === "saving") {
    return "Saving…";
  }

  if (status === "unsaved") {
    return "Unsaved changes";
  }

  return "Sync error — click to retry";
}

export function SyncStatus({ onRetry, className }: SyncStatusProps) {
  const status = useAppSelector(selectAggregateSyncStatus);
  const skippedUnsupported = useAppSelector(selectSkippedUnsupported);
  const errorMessage = useAppSelector(selectSyncErrorMessage);
  const label = getSyncLabel(status);
  const tooltipContent =
    skippedUnsupported > 0
      ? `${label} · ${skippedUnsupported} unsupported hidden`
      : label;
  const accessibleLabel =
    status === "error" && errorMessage
      ? `${tooltipContent}. ${errorMessage}`
      : tooltipContent;

  if (status === "error") {
    return (
      <Tooltip content={tooltipContent} side="bottom">
        <button
          type="button"
          className={cx(styles.status, styles.retryButton, className)}
          data-status={status}
          aria-label={accessibleLabel}
          onClick={onRetry}
        >
          <AlertCircle size={17} aria-hidden="true" />
        </button>
      </Tooltip>
    );
  }

  const Icon = SYNC_ICONS[status];

  return (
    <Tooltip content={tooltipContent} side="bottom">
      <span
        className={cx(styles.status, className)}
        data-status={status}
        role="status"
        aria-label={tooltipContent}
      >
        <Icon size={17} aria-hidden="true" />
      </span>
    </Tooltip>
  );
}
