// components/PaystackCheckoutForm.jsx
import React, { useState, useEffect } from 'react';
import { PaystackButton } from 'react-paystack';
import './PaystackCheckoutForm.css';

const PaystackCheckoutForm = () => {
  const publicKey = "pk_test_b9311b5a859b41c6a87d18e002d55f65ceb31ff8"; // Replace with your actual key
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [usdAmount, setUsdAmount] = useState("");
  const [exchangeRate, setExchangeRate] = useState(120); // fallback


  useEffect(() => {
    const fetchExchangeRate = async () => {
      try {
        const res = await fetch("https://api.exchangeratesapi.io/latest?base=EUR&symbols=USD,KES&access_key=b13c6240bcdf2fb0653a0a1e1f10950c");
        const data = await res.json();

        if (data && data.rates && data.rates.KES) {
           console.log("Exchange rate data:", data);
          const usdToEur = data.rates["USD"];
          const kesToEur = data.rates["KES"];
          const usdToKes = kesToEur / usdToEur;
          setExchangeRate(usdToKes);
        }
        console.log("Exchange rate fetched:", data.rates.KES);
      } catch (error) {
        console.error("Exchange rate fetch failed:", error);
      }
    };
    fetchExchangeRate();
  }, []);

  
  const kesAmount = parseFloat(usdAmount || 0) * exchangeRate;

  const componentProps = {
    email,
    amount: Math.round(kesAmount * 100),
    publicKey,
    currency: "KES", // 💡 Paystack will convert other cards to this
    metadata: {
      name,
      usdAmount: `${usdAmount} USD`,
      note: "Charged in Kenyan Shillings",
    },
    text: "Pay Now",
    onSuccess: (response) => alert(`✅ Success! Reference: ${response.reference}`),
    onClose: () => alert("❌ Payment closed"),
  };

  return (
    <div className="checkout-container">
      <h2>💳 Complete Payment</h2>

      <form className="checkout-form" onSubmit={(e) => e.preventDefault()}>
        <label>Full Name</label>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} required />

        <label>Email Address</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

        <label>Amount (USD)</label>
        <input
          type="number"
          value={usdAmount}
          onChange={(e) => setUsdAmount(e.target.value)}
          min="1"
          step="0.01"
          required
        />

        <p style={{ fontSize: '14px', color: '#ccc' }}>
          You’ll be charged in <strong>Kenyan Shillings (KES)</strong> based on your USD input. Your card provider will handle conversion.
        </p>

      <p style={{ fontSize: '13px', color: '#aaa', marginTop: '4px' }}>
        Current rate: <strong>1 USD ≈ kSh {exchangeRate.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong>
      </p>

      <label>Amount in KES: {kesAmount.toLocaleString()}</label>

      <PaystackButton {...componentProps}   
      disabled={!email || !usdAmount || isNaN(usdAmount) || componentProps.amount < 100}
      className="paystack-button" />
      </form>
    </div>
  );
};

export default PaystackCheckoutForm;
