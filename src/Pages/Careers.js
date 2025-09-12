import React from "react";
import "./Careers.css";
import { useNavigate } from "react-router-dom";

const Careers = () => {
  const navigate = useNavigate();

  return (
    <div className="careers-page">
      <div className="careers-hero">
        <h1>🚀 Join Green Books</h1>
        <p>
          We’re not just building a digital library — we’re shaping the future of
          education access and sustainability.
        </p>
        <button className="apply-btn" onClick={() => navigate("/contact")}>
          Get in Touch
        </button>
      </div>

      <section className="careers-section">
        <h2>🌍 Who We Are</h2>
        <p>
          <strong>Green Books</strong> is an online academic library dedicated to
          democratizing university-level learning (Technoversity). We host documents, digitized
          course material, and student-written resources for learners across the globe.
        </p>
        <p>
          Through features like our lecture <strong>Studio</strong>, blog publishing,
          document uploads, and AI-powered digesting, we empower students, lecturers,
          and researchers to collaborate, share, and grow together.
        </p>
      </section>

      <section className="careers-section">
        <h2>✨ What Makes Us Unique</h2>
        <ul>
          <li>🧠 <strong>AI-Powered Learning:</strong> Documents come to life with custom summaries, explanations, and analysis powered by AI.</li>
          <li>🎙️ <strong>Studio for Lecturers:</strong> Record audio/video lectures tied to documents — and publish them for students to learn from, anytime.</li>
          <li>🌱 <strong>Eco-Inspired Mission:</strong> Every document you digitize and publish earns you carbon footprints. Knowledge sharing meets sustainability.</li>
          <li>📝 <strong>Blogs with Insight:</strong> Users can publish blog posts, share research, and voice ideas — all in one place.</li>
        </ul>
      </section>

      <section className="careers-section">
        <h2>👩🏽‍💻 Who We’re Looking For</h2>
        <p>We're currently looking for passionate contributors who can help us scale:</p>
        <ul>
          <li>🔧 Developers (React, Node, Firebase, MongoDB)</li>
          <li>📚 Academic Contributors (students, lecturers, note writers)</li>
          <li>📣 Content Moderators & Community Managers</li>
          <li>💬 Outreach & Partnership Coordinators</li>
        </ul>
        <p>
          Whether you're a student, educator, or tech enthusiast — Green Books offers a platform to contribute meaningfully.
        </p>
      </section>

      <section className="careers-section">
        <h2>📬 Apply Now</h2>
        <p>
          If you're excited to make education more accessible and knowledge more powerful,
          reach out via the <a href="/contact">Contact Page</a>.
        </p>
        <p>Let’s build a better learning world, together.</p>
      </section>
    </div>
  );
};

export default Careers;
