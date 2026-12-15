import { lazy, Suspense } from "react";
import { createBrowserRouter } from "react-router";
import { LoginPage } from "../../pages/login-page/login-page";
import { RegisterPage } from "../../pages/register-page/register-page";
import { WelcomePage } from "../../pages/welcome-page/welcome-page";
import { PageStatus } from "../../shared/ui/page-status/page-status";
import { GuestRoute } from "./guest-route";
import { ProtectedRoute } from "./protected-route";

const MapPage = lazy(() =>
  import("../../pages/map-page/map-page").then((module) => ({
    default: module.MapPage,
  })),
);

export const router = createBrowserRouter([
  {
    path: "/",
    element: <WelcomePage />,
  },
  {
    element: <GuestRoute />,
    children: [
      {
        path: "/login",
        element: <LoginPage />,
      },
      {
        path: "/register",
        element: <RegisterPage />,
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "/map",
        element: (
          <Suspense fallback={<PageStatus isLoading title="Loading map…" />}>
            <MapPage />
          </Suspense>
        ),
      },
    ],
  },
]);
