import React from "react";
import "./Legal.css"; 

const PrivacyPolicy = () => {
  return (
    <div className="legal-container">
      <h1 className="legal-title">🔐 Privacy Policy</h1>
      <p className="legal-text">Last Updated: {new Date().toLocaleDateString()}</p>

      {/* Table of Contents */}
      <div className="legal-toc">
        <p>📜 **Quick Navigation:**</p>
        <ul>
          <li><a href="#data-we-collect">📂 Data We Collect</a></li>
          <li><a href="#how-we-use-data">💡 How We Use Your Data</a></li>
          <li><a href="#content-ownership">📚 Content Ownership</a></li>
          <li><a href="#security">🔒 Security</a></li>
          <li><a href="#your-rights">🛠 Your Rights</a></li>
        </ul>
      </div>

      {/* Expandable Sections */}
      <details id="data-we-collect">
        <summary>📂 Data We Collect</summary>
        <p>We collect:</p>
        <ul>
          <li>🔹 **Account Info:** Name, email, profile picture.</li>
          <li>🔹 **Content Data:** Books, blogs, videos, comments.</li>
          <li>🔹 **Analytics:** How you interact with Green Books.</li>
        </ul>
      </details>

      <details id="how-we-use-data">
        <summary>💡 How We Use Your Data</summary>
        <p>Your data helps us:</p>
        <ul>
          <li>✔ Improve recommendations.</li>
          <li>✔ Prevent spam & abuse.</li>
          <li>✔ Communicate updates.</li>
        </ul>
      </details>

      <details id="content-ownership">
        <summary>📚 Content Ownership</summary>
        <p>
          You **own** your uploaded books, blogs, and videos.  
          However, by publishing on Green Books, you grant us a **license** to host, display, and distribute them.
        </p>
      </details>

      <details id="security">
        <summary>🔒 Security Measures</summary>
        <p>We use **encryption and access controls** to protect your data.</p>
      </details>

      <details id="your-rights">
        <summary>🛠 Your Rights</summary>
        <p>You can **delete your account, update details, or request data removal** anytime.</p>
      </details>

      <p>📧 Need help? Contact us: <a href="mailto:support@greenbooks.co.ke">support@greenbooks.co.ke</a></p>
    </div>
  );
};

export default PrivacyPolicy;
