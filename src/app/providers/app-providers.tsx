import { RouterProvider } from "react-router";
import { ThemeProvider } from "../../features/theme";
import { router } from "../router/router";
import { StoreProvider } from "./store-provider";

export function AppProviders() {
  return (
    <ThemeProvider>
      <StoreProvider>
        <RouterProvider router={router} />
      </StoreProvider>
    </ThemeProvider>
  );
}
