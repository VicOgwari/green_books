import React from "react";
import "./Legal.css"; 

const TermsOfService = () => {
  return (
    <div className="legal-container">
      <h1 className="legal-title">📜 Terms of Service</h1>
      <p className="legal-text">Last Updated: {new Date().toLocaleDateString()}</p>

      <div className="legal-toc">
        <p>📜 **Quick Navigation:**</p>
        <ul>
          <li><a href="#accounts">👤 User Accounts</a></li>
          <li><a href="#content">📚 Publishing & Ownership</a></li>
          <li><a href="#behavior">🚨 User Conduct</a></li>
          <li><a href="#termination">⚠ Account Termination</a></li>
        </ul>
      </div>

      <details id="accounts">
        <summary>👤 User Accounts</summary>
        <p>To post content or join lectures, you must **sign up**.</p>
      </details>

      <details id="content">
        <summary>📚 Publishing & Ownership</summary>
        <p>📘 You own your books, blogs, and lectures, but we **may feature them** within Green Books.</p>
      </details>

      <details id="behavior">
        <summary>🚨 User Conduct</summary>
        <p>✔ Be respectful.  
          ❌ No spam, hate speech, or plagiarism.</p>
      </details>

      <details id="termination">
        <summary>⚠ Account Termination</summary>
        <p>We may **suspend or delete accounts** that violate these terms.</p>
      </details>

      <p>📧 Questions? Contact: <a href="mailto:support@greenbooks.co.ke">support@greenbooks.co.ke</a></p>
    </div>
  );
};

export default TermsOfService;
