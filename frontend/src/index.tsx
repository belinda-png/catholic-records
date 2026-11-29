import "./index.css";
import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import { LoginGate } from "./components/LoginGate";
import { SessionGate } from "./components/SessionGate";

const rootEl = document.getElementById("root");
if (rootEl) {
  ReactDOM.createRoot(rootEl).render(
    <LoginGate>
      <SessionGate>
        <App />
      </SessionGate>
    </LoginGate>
  );
}