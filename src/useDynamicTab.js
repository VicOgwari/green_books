import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const useDynamicTab = () => {
  const location = useLocation();

  useEffect(() => {
    // Change title
    switch (location.pathname) {
      case "/home":
        document.title = "Home - My Website";
        updateFavicon("/favicon-home.ico");
        break;
      case "/about":
        document.title = "About Us - My Website";
        updateFavicon("/favicon-about.ico");
        break;
      default:
        document.title = "My Website";
        updateFavicon("/favicon-default.ico");
    }
  }, [location]);

  const updateFavicon = (faviconUrl) => {
    const link = document.querySelector("link[rel~='icon']");
    if (link) {
      link.href = faviconUrl;
    } else {
      const newLink = document.createElement("link");
      newLink.rel = "icon";
      newLink.href = faviconUrl;
      document.head.appendChild(newLink);
    }
  };
};

export default useDynamicTab;
