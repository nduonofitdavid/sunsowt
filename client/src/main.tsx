import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import "./index.css";
import App from "./App";
import { AuthProvider } from "./contexts/auth.context";
import { ThemeProvider } from "./contexts/theme.context";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <MotionConfig reducedMotion="user" transition={{ ease: [0.22, 1, 0.36, 1] }}>
        <LazyMotion features={domAnimation} strict>
          <ThemeProvider><AuthProvider><App /></AuthProvider></ThemeProvider>
        </LazyMotion>
      </MotionConfig>
    </BrowserRouter>
  </StrictMode>,
);
