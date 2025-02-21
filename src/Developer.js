import React from "react";
import "./Developer.css";

const Developer = () => {
  return (
    <div className="dev-container">
      <h1 className="dev-title">👨‍💻 Midland Corp </h1>
      <p className="dev-text">Hi, I'm <strong>Vic</strong> from Midland Corp. I build full-stack applications like this one using React, Firebase, MongoDB and other technologies.</p>
      
      <div className="dev-links">
        <a href="mailto:vicogwari@gmail.com" className="dev-btn">📧 Email Me</a>
        <a href="https://github.com/yourgithub" className="dev-btn">🐙 GitHub</a>
        <a href="https://linkedin.com/in/yourprofile" className="dev-btn">🔗 LinkedIn</a>
      </div>
    </div>
  );
};

export default Developer;
