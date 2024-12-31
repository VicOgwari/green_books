import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const useDynamicTitle = () => {
  const location = useLocation();

  useEffect(() => {
    // Set the title based on the route
    switch (location.pathname) {
      case "/home":
        document.title = "Home - My Website";
        break;
      case "/about":
        document.title = "About Us - My Website";
        break;
      case "/contact":
        document.title = "Contact - My Website";
        break;
      default:
        document.title = "My Website";
    }
  }, [location]);
};

export default useDynamicTitle;
