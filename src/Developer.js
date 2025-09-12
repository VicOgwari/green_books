import React, { useState } from "react";
import Modal from "react-modal";
import "./Developer.css";
import MpesaPayment from "./MpesaPayment";
import PaystackCheckoutForm from './PaystackChekoutForm';
import PayPalCheckoutButton from './PayPalCheckoutButton';

Modal.setAppElement("#root"); // Set the app element for accessibility
const Developer = () => {
  
  const [showPayment, setShowPayment] = useState(false);
  const [showPayPal, setShowPayPal] = useState(false); 
  const [showMpesa, setShowMpesa] = useState(false); 
  const CONSUMER_KEY = process.env.REACT_APP_CONSUMER_KEY;
  const CONSUMER_SECRET = process.env.REACT_APP_CONSUMER_SECRET;


  const handlePayment = () => {
    setShowPayment(true); // Show payment modal
  };

  const getTimestamp = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = (`0${now.getMonth() + 1}`).slice(-2);
    const day = (`0${now.getDate()}`).slice(-2);
    const hour = (`0${now.getHours()}`).slice(-2);
    const minute = (`0${now.getMinutes()}`).slice(-2);
    const second = (`0${now.getSeconds()}`).slice(-2);
    return `${year}${month}${day}${hour}${minute}${second}`;
  };




  return (
    <div className="dev-container">
      <h1 className="dev-title">👨‍💻 Midland Corp </h1>
      <p className="dev-text">Hi, this is <strong>Midland Corp</strong>. We build customized full-stack applications like this one & also offer lessons on frameworks used to build such services.</p>
      
      <div className="donation-buttons">
          <a href="mailto:ogwarivic@gmail.com" className="dev-btn">📧 Email Me</a>
          <a href="https://github.com/VicOgwari" className="dev-btn" target="_blank" rel="noopener noreferrer">🐙 GitHub</a>
          <a href="https://www.linkedin.com/in/victor-or-58ba44321/" className="dev-btn" target="_blank" rel="noopener noreferrer">🔗 LinkedIn</a>
          <a href="https://x.com/VicoHq" className="dev-btn" target="_blank" rel="noopener noreferrer">🐦 Twitter</a>
          {/* <button className="dev-btn" onClick={() => setShowMpesa(true)}>📲 M-PESA</button>
          <button className="dev-btn" onClick={() => setShowPayPal(true)}>💳 PayPal</button> */}
        </div>

       {/* Paystack Payment Modal */}
        <Modal
          isOpen={showPayment}
          onRequestClose={() => setShowPayment(false)}
          style={{
            content: {
              maxWidth: '500px',
              margin: 'auto',
              padding: '20px',
              borderRadius: '10px',
              boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
              background: 'linear-gradient(135deg,rgb(232, 197, 232) 0%,rgb(50, 58, 67) 100%)'            },
          }}
        >
          <button onClick={() => setShowPayment(false)} style={{ float: 'right' }}>✖️</button>
          <PaystackCheckoutForm />
        </Modal>

      {/* PayPal Modal */}
      <Modal
        isOpen={showPayPal}
        onRequestClose={() => setShowPayPal(false)}
        style={{
          content: {
            maxWidth: '500px',
            maxHeight: '500px',
            margin: 'auto',
            padding: '20px',
            borderRadius: '10px',
            boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
            background: 'linear-gradient(135deg,rgb(240,240,240) 0%,rgb(240,240,255) 100%)',
          }
        }}
      >
        <button onClick={() => setShowPayPal(false)} style={{ float: 'right' }}>✖️</button>
        <PayPalCheckoutButton />
      </Modal>

      {/* Mpesa Modal */}
      <Modal
        isOpen={showMpesa}
        onRequestClose={() => setShowPayPal(false)}
        style={{
          content: {
            maxWidth: '500px',
            maxHeight: '500px',
            margin: 'auto',
            padding: '20px',
            borderRadius: '10px',
            boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
            background: 'linear-gradient(135deg,rgb(240,240,240) 0%,rgb(240,240,255) 100%)',
          }
        }}
      >
        <button onClick={() => setShowMpesa(false)} style={{ float: 'right' }}>✖️</button>
        <MpesaPayment />
      </Modal>

    </div>
    
    
  );
};

export default Developer;