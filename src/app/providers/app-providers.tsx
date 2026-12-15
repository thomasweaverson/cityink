import { RouterProvider } from "react-router";
import { router } from "../router/router";
import { StoreProvider } from "./store-provider";

export function AppProviders() {
  return (
    <StoreProvider>
      <RouterProvider router={router} />
    </StoreProvider>
  );
}
