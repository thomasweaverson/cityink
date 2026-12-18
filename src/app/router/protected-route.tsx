import { Navigate, Outlet } from "react-router";
import { useGetSessionQuery } from "../../features/auth";
import { PageStatus } from "../../shared/ui/page-status";
import { SessionErrorState } from "./session-error-state";

export function ProtectedRoute() {
  const { data: session, isLoading, isError, error, isFetching, refetch } =
    useGetSessionQuery();

  if (isLoading) {
    return <PageStatus isLoading title="Checking your session…" />;
  }

  if (isError) {
    return (
      <SessionErrorState
        error={error}
        isRetrying={isFetching}
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
