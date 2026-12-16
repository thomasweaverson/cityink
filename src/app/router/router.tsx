import { Suspense } from "react";
import { createBrowserRouter } from "react-router";
import { LoginPage } from "../../pages/login-page/login-page";
import { RegisterPage } from "../../pages/register-page/register-page";
import { WelcomePage } from "../../pages/welcome-page/welcome-page";
import { PageStatus } from "../../shared/ui/page-status";
import { GuestRoute } from "./guest-route";
import { MapPage } from "./lazy-map-page";
import { ProtectedRoute } from "./protected-route";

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
