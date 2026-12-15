import { RefreshCw } from "lucide-react";
import { useGetSessionQuery } from "../../features/auth/api/auth-api";
import { useLogout } from "../../features/auth/model/use-logout";
import { useWorkspaceBootstrap } from "../../features/auth/model/use-workspace-bootstrap";
import { useGetMyMapQuery } from "../../entities/map/api/map-api";
import { useGetMapObjectsQuery } from "../../entities/map-object/api/map-object-api";
import { Button } from "../../shared/ui/button/button";
import { PageStatus } from "../../shared/ui/page-status/page-status";
import { MapEditor } from "../../widgets/map-editor";
import styles from "./map-page.module.css";

export function MapPage() {
  const { status, error, errorStage, retry } = useWorkspaceBootstrap();
  const { data: session } = useGetSessionQuery();
  const { logout, isLoading: isLoggingOut, error: logoutError } = useLogout();
  const { data: map } = useGetMyMapQuery(undefined, { skip: status !== "ready" });
  const { data: objects } = useGetMapObjectsQuery(undefined, { skip: status !== "ready" });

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
    const title =
      errorStage === "map"
        ? "Could not create or load your map"
        : errorStage === "objects"
          ? "Could not load map objects"
          : "Could not load your workspace";

    return (
      <PageStatus
        title={title}
        description={error?.message ?? "Something went wrong. Please try again."}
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
        mapName={map.name}
        userEmail={session.user.email}
        userName={session.user.name}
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
