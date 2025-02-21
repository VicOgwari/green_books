import React from "react";
import "./Footer.css";

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-content">
        <p>
          Developed by{" "}
          <a href="/developer" className="dev-link">
            Midland Corp
          </a>
        </p>
        <p>&copy; {new Date().getFullYear()} Green Books. All Rights Reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;
