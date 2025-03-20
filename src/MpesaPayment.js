import React, { useState } from "react";

const MpesaPayment = () => {
  const [phoneNumber, setPhoneNumber] = useState(localStorage.getItem('phone') || "");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const TRIGGER = process.env.REACT_APP_TRIGGER;


  const handlePayment = async () => {
    if (!phoneNumber || !amount) {
      alert("Please enter phone number and amount");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${TRIGGER}/api/mpesa/stkpush`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber, amount }),
      });

      const data = await response.json();
      alert(data.ResponseDescription || "Payment request sent!");

    } catch (error) {
      console.error("Payment error:", error);
      alert("Error processing payment");
    }

    setLoading(false);
  };

  return (
    <div style={styles.container}>
      <h2>M-Pesa Payment</h2>
      <input
        type="text"
        placeholder="Enter phone number (e.g. 2547xxxxxxxx)"
        value={phoneNumber}
        onChange={(e) => setPhoneNumber(e.target.value)}
        style={styles.input}
      />
      <input
        type="number"
        placeholder="Enter amount"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        style={styles.input}
      />
      <button onClick={handlePayment} style={styles.button} disabled={loading}>
        {loading ? "Processing..." : "Pay via M-Pesa"}
      </button>
    </div>
  );
};

const styles = {
  container: {
    textAlign: "center",
    padding: "20px",
    backgroundColor: "#f4f4f4",
    borderRadius: "8px",
    maxWidth: "400px",
    margin: "auto",
  },
  input: {
    width: "100%",
    padding: "10px",
    margin: "10px 0",
    borderRadius: "5px",
    border: "1px solid #ddd",
  },
  button: {
    padding: "10px 20px",
    backgroundColor: "#0a6c07",
    color: "white",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
  },
};

export default MpesaPayment;
