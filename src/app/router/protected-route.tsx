import { Navigate, Outlet } from "react-router";
import { useGetSessionQuery } from "../../features/auth/api/auth-api";
import { Button } from "../../shared/ui/button/button";
import { PageStatus } from "../../shared/ui/page-status/page-status";

export function ProtectedRoute() {
  const { data: session, isLoading, isError, isFetching, refetch } = useGetSessionQuery();

  if (isLoading) {
    return <PageStatus isLoading title="Checking your session…" />;
  }

  if (isError) {
    return (
      <PageStatus
        title="Unable to verify your session"
        description="Make sure the backend is running and try again."
        action={
          <Button
            onClick={() => {
              void refetch();
            }}
            isLoading={isFetching}
          >
            Try again
          </Button>
        }
      />
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
