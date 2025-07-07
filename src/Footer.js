import React from "react";
import "./Footer.css";
import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-content">
        <p>
          Developed by{" "}
          <Link to="/developer" className="dev-link">
            Midland Corp
          </Link>
        </p>
        <p>&copy; {new Date().getFullYear()} Green Books.</p>

        <div className="footer-links">
          <Link to="/about" className="footer-link">About</Link>
          <span className="footer-divider">|</span>
          <Link to="/contact" className="footer-link">Contact</Link>
          <span className="footer-divider">|</span>
          <Link to="/careers" className="footer-link">Careers</Link>
          <span className="footer-divider">|</span>
          <Link to="/terms-of-service" className="footer-link">Terms of Service</Link>
          <span className="footer-divider">|</span>
          <Link to="/privacy-policy" className="footer-link">Privacy Policy</Link>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
