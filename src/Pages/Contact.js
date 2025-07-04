import React, { useState } from "react";
import "./Contact.css";
import axios from "axios";

const TRIGGER = process.env.REACT_APP_TRIGGER;

const Contact = () => {
  const [form, setForm] = useState({ name: "", email: "", whatsapp: "", message: "" });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const res = await axios.post(`${TRIGGER}/api/contact`, form);
      if (res.status === 200) {
        setSubmitted(true);
      } else {
        setError("Something went wrong. Please try again.");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to send message.");
    }
  };

  return (
    <div className="contact-page">
      <h1>📬 Contact Us</h1>

      {!submitted ? (
        <form className="contact-form" onSubmit={handleSubmit}>
          <input type="text" name="name" placeholder="Your Name" required value={form.name} onChange={handleChange} />
          <input type="email" name="email" placeholder="Your Email" required value={form.email} onChange={handleChange} />
          <input type="text" name="whatsapp" placeholder="WhatsApp Number" value={form.whatsapp} onChange={handleChange} />
          <textarea name="message" placeholder="Your Message" required value={form.message} onChange={handleChange} />
          <button type="submit">Send Message</button>
          {error && <p className="error-text">{error}</p>}
        </form>
      ) : (
        <p className="success-text">✅ Thanks! We'll get back to you soon.</p>
      )}
    </div>
  );
};

export default Contact;
