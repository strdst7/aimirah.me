import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ErrorBoundary } from "@aimirah/shared/ErrorBoundary";
import "./index.css";
import App from "./App";
import { CatalogProvider } from "./data/CatalogContext";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary label="aimirah.mixtape">
      <CatalogProvider>
        <App />
      </CatalogProvider>
    </ErrorBoundary>
  </StrictMode>
);
