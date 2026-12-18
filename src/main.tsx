import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/manrope";
import "./app/styles/reset.css";
import "./app/styles/variables.css";
import "./app/styles/themes.css";
import "./app/styles/global.css";
import "./app/styles/maplibre-theme.css";
import { AppProviders } from "./app/providers/app-providers";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element #root was not found");
}

createRoot(rootElement).render(
  <StrictMode>
    <AppProviders />
  </StrictMode>,
);
