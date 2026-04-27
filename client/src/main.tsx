import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App.tsx";

// app contexts
import { GeneralContextProvider } from "./contexts/general.context.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
    <GeneralContextProvider>
      <App />
    </GeneralContextProvider>
    </BrowserRouter>
  </StrictMode>,
);
