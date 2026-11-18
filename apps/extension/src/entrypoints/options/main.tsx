import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../../assets/styles.css";
import { Options } from "../../components/options.js";

const root = document.getElementById("root");
if (!root) throw new Error("#root element not found");

createRoot(root).render(
  <StrictMode>
    <Options />
  </StrictMode>,
);
