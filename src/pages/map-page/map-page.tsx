import { RefreshCw } from "lucide-react";
import {
  useGetSessionQuery,
  useLogout,
  useWorkspaceBootstrap,
  type WorkspaceBootstrapStage,
} from "../../features/auth";
import { useGetMyMapQuery } from "../../entities/map/api/map-api";
import { useGetMapObjectsQuery } from "../../entities/map-object/api/map-object-api";
import { toApiError } from "../../shared/api/api-error";
import { getApiErrorUserMessage } from "../../shared/api/api-error-user-message";
import { Button } from "../../shared/ui/button";
import { PageStatus } from "../../shared/ui/page-status";
import { MapEditor } from "../../widgets/map-editor";
import styles from "./map-page.module.css";

function getWorkspaceErrorTitle(
  stage: WorkspaceBootstrapStage | null,
): string {
  if (stage === "session") {
    return "Could not verify your session";
  }

  if (stage === "map") {
    return "Could not create or load your map";
  }

  if (stage === "objects") {
    return "Could not load map objects";
  }

  return "Could not load your workspace";
}

export function MapPage() {
  const { status, error, errorStage, retry } = useWorkspaceBootstrap();
  const { data: session } = useGetSessionQuery();
  const { logout, isLoading: isLoggingOut, error: logoutError } = useLogout();
  const {
    data: map,
    isError: isMapError,
    error: mapError,
    refetch: refetchMap,
  } = useGetMyMapQuery(undefined, { skip: status !== "ready" });
  const {
    data: objects,
    isError: isObjectsError,
    error: objectsError,
    refetch: refetchObjects,
  } = useGetMapObjectsQuery(undefined, { skip: status !== "ready" });

  if (status === "loading") {
    return (
      <PageStatus
        isLoading
        title="Loading your map…"
        description="Preparing your workspace."
      />
    );
  }

  if (status === "error") {
    const title = getWorkspaceErrorTitle(errorStage);

    return (
      <PageStatus
        title={title}
        description={
          error
            ? getApiErrorUserMessage(error)
            : "Something went wrong. Please try again."
        }
        action={
          <Button
            onClick={() => {
              void retry();
            }}
          >
            <RefreshCw size={16} aria-hidden="true" />
            Try again
          </Button>
        }
      />
    );
  }

  if (!session) {
    return null;
  }

  if (!map || !objects) {
    const loadError = isMapError ? mapError : isObjectsError ? objectsError : null;

    if (loadError) {
      return (
        <PageStatus
          title={isMapError ? "Could not load your map" : "Could not load map objects"}
          description={getApiErrorUserMessage(toApiError(loadError))}
          action={
            <Button
              onClick={() => {
                void refetchMap();
                void refetchObjects();
              }}
            >
              <RefreshCw size={16} aria-hidden="true" />
              Try again
            </Button>
          }
        />
      );
    }

    return (
      <PageStatus
        isLoading
        title="Loading your map…"
        description="Preparing your workspace."
      />
    );
  }

  return (
    <main className={styles.page}>
      <MapEditor
        userId={session.user.id}
        userEmail={session.user.email}
        initialObjects={objects}
        onSignOut={() => {
          void logout();
        }}
        isSigningOut={isLoggingOut}
      />
      {logoutError ? (
        <p className={styles.logoutError} role="alert">
          {logoutError}
        </p>
      ) : null}
    </main>
  );
}
