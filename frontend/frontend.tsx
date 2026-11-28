import React from "react";
import { createRoot, type Root } from "react-dom/client";
import "./index.css";
import { App } from "./App";

declare global {
  interface Window {
    __appRoot?: Root;
  }
}

const container = document.getElementById("root")!;
const root = window.__appRoot ?? createRoot(container);
window.__appRoot = root;
root.render(<App />);
