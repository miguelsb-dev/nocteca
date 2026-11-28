import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import App from "./App";
import { isNoctecaApp } from "./lib/platform";
import "./styles/tokens.css";
import "./styles/app.css";

/** APK WebView: hueco bajo la hora + modo owner. */
(() => {
  if (isNoctecaApp() || window.matchMedia("(display-mode: standalone)").matches) {
    document.documentElement.classList.add("is-android-webview");
  }
  if (isNoctecaApp()) {
    document.documentElement.classList.add("is-nocteca-app");
  }
})();

const base = import.meta.env.BASE_URL || "/";
const useHash = base === "./" || base === ".";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {useHash ? (
      <HashRouter>
        <App />
      </HashRouter>
    ) : (
      <BrowserRouter basename={base.replace(/\/$/, "") || "/"}>
        <App />
      </BrowserRouter>
    )}
  </StrictMode>,
);
