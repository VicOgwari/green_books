// components/PayPalCheckoutButton.js
import React from 'react';
import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js';

const PayPalCheckoutButton = () => {
  return (
    <PayPalScriptProvider options={{ 
      clientId: "ATYa2D4pbimcwhM2fRByjSRGgPZynHicuv8Hy9_fmivhvgcHMvDpDjsoXdV0EYSt6fNgYyqQAtKuIi8c",
      currency: "USD" }}>
      <PayPalButtons
        style={{ layout: "vertical", color: "blue", shape: "pill", label: "pay" }}
        createOrder={(data, actions) => {
          return actions.order.create({
            purchase_units: [{ amount: { value: "10.00" } }],
          });
        }}
        onApprove={async (data, actions) => {
          const details = await actions.order.capture();
          alert(`✅ Payment completed by ${details.payer.name.given_name}`);
          console.log("Payment details:", details);
        }}
        onError={(err) => {
          console.error("❌ PayPal Checkout error:", err);
        }}
      />
    </PayPalScriptProvider>
  );
};

export default PayPalCheckoutButton;
