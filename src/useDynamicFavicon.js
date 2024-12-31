import { useLocation } from "react-router-dom";
import useDynamicFavicon from "./useDynamicFavicon";

function App() {
  const location = useLocation();

  useDynamicFavicon(
    location.pathname === "/home"
      ? "/favicon-home.ico"
      : location.pathname === "/about"
      ? "/favicon-about.ico"
      : "/favicon-default.ico"
  );

  return (
    <Routes>
      {/* Your route definitions */}
    </Routes>
  );
}
