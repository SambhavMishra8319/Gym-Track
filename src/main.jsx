import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource-variable/archivo/wdth.css";
import App from "./App";
import { FeedbackProvider } from "./components/ui";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { isNative } from "./native";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <FeedbackProvider>
          <App />
        </FeedbackProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>
);

if (import.meta.env.PROD && !isNative && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch((err) => console.warn("Offline support unavailable:", err));
}
