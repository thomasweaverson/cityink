import { Navigate, Outlet } from "react-router";
import { useGetSessionQuery } from "../../features/auth";
import { PageStatus } from "../../shared/ui/page-status";

export function GuestRoute() {
  const { data: session, isLoading } = useGetSessionQuery();

  if (isLoading) {
    return <PageStatus isLoading title="Checking your session…" />;
  }

  if (session) {
    return <Navigate to="/map" replace />;
  }

  return <Outlet />;
}
