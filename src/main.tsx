import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { readDestination, useStore } from "./store";
import "./index.css";

function restoreDestination() {
  const next = readDestination();
  const state = useStore.getState();
  if (state.focus !== next) state.select(next, "history");
}
window.addEventListener("popstate", restoreDestination);
window.addEventListener("hashchange", restoreDestination);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
