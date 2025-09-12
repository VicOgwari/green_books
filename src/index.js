import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter as Router } from "react-router-dom";
import "./index.css";
import App from "./App";
import Splash from "./Splash.js"
import { GoogleOAuthProvider } from "@react-oauth/google";
import { HelmetProvider } from "react-helmet-async"

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <React.StrictMode>
    <HelmetProvider>
      <GoogleOAuthProvider clientId="894516605829-as8cplostlhlkho7shncitak8e2iocs6.apps.googleusercontent.com">
        <Router>
          <Splash>
            <App />
          </Splash>
        </Router>
      </GoogleOAuthProvider>
    </HelmetProvider>
  </React.StrictMode>
);

// ✅ Register the Firebase Messaging Service Worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
        // Register PWA SW
    navigator.serviceWorker
      .register("/service-worker.js")
      .then((reg) => console.log("✅ PWA Service Worker registered:", reg))
      .catch((err) => console.error("❌ PWA Service Worker failed:", err));

    // Register Firebase Messaging SW
    navigator.serviceWorker
      .register("/firebase-messaging-sw.js")
      .then((registration) => {
        console.log("✅ Service Worker registered:", registration);
      })
      .catch((error) => {
        console.error("❌ Service Worker registration failed:", error);
      });
  });
}
