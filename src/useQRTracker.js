import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";

export default function useQRTracker() {
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);

    if (params.get("ref") === "qr") {
      console.log("✅ User came from a QR code!");

      // 👉 Example 1: Save locally
      sessionStorage.setItem("cameFromQR", "true");

      // 👉 Example 2: Send to Google Analytics (if using gtag)
      if (window.gtag) {
        window.gtag("event", "qr_visit", {
          event_category: "User Acquisition",
          event_label: "QR Code", // no more pathname
        });
      }

      // 👉 Example 3: Send to your backend for stats
      const TRIGGER = process.env.REACT_APP_TRIGGER;
      axios.post(`${TRIGGER}/increment-qr`)
        .then(() => console.log("📈 QR scan counted"))
        .catch(err => console.error("❌ Failed to count QR scan:", err));
    }
  }, [location]);
}
