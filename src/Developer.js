import React, { useState } from "react";
import "./Developer.css";
import MpesaPayment from "./MpesaPayment";

const Developer = () => {
  
  const [showPayment, setShowPayment] = useState(false);
  const handlePayment = () => {
    setShowPayment(true); // Show payment modal
  };
  return (
    <div className="dev-container">
      <h1 className="dev-title">👨‍💻 Midland Corp </h1>
      <p className="dev-text">Hi, I'm <strong>Vic</strong> from Midland Corp. I build customized full-stack applications like this one & also offer lessons on frameworks used to build such services.</p>
      
      <div className="dev-links">
        <a href="mailto:ovogwari@gmail.com" className="dev-btn">📧 Email Me</a>
        <a href="https://github.com/VicOgwari" className="dev-btn" target="_blank" rel="noopener noreferrer">🐙 GitHub</a>
        <a href="https://www.linkedin.com/in/victor-or-58ba44321/" className="dev-btn" target="_blank" rel="noopener noreferrer">🔗 LinkedIn</a>
        <a href="https://x.com/VicoHq" className="dev-btn" target="_blank" rel="noopener noreferrer">🐦 Twitter</a>
        <button className="dev-btn" onClick={handlePayment}>💰 Donate</button>
      </div>

       {/* M-Pesa Payment Modal */}
       {showPayment && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>📱 M-Pesa Payment</h2>
            <MpesaPayment />
            <button onClick={() => setShowPayment(false)} className="close-btn">❌ Close</button>
          </div>
        </div>
      )}

    </div>
    
  );
};

export default Developer;