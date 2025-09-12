// src/components/Splash.js
import { useEffect, useState } from "react";
import "./Splash.css";

export default function Splash({ children }) {
  const [show, setShow] = useState(true);

  useEffect(() => {
    // Show splash for 3.5 seconds (tweak as needed)
    const timer = setTimeout(() => setShow(false), 3500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      {show && <div className="splash-screen" />}
      {!show && children}
    </>
  );
}
